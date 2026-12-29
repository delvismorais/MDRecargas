
import { COOKIE_NAME, COMPANY_INFO, POINTS_EARN_THRESHOLD_CENTS, POINT_VALUE_CENTS } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, adminProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { sql } from "drizzle-orm";
import { queueAccountWelcomeEmail } from "./_core/accountWelcome";
import { sendEmail } from "./_core/email";
import { generateEmailSubject, generateEmailHTML } from "./_core/emailTemplates";
import { formatPrice } from "../client/src/const";
import { runInBackground } from "./_core/background";
import { randomUUID } from "node:crypto";
import { decodeProofUpload, MAX_PROOF_BASE64_LENGTH, PROOF_MIME_TYPES, sanitizeUploadFilename } from "./_core/uploadValidation";
import { createOrderTrackingToken, verifyOrderTrackingToken, buildOrderTrackingUrl, resolveOrderTrackingCode, isShortOrderTrackingToken } from "./_core/orderTracking";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
    
    // ========== ROTAS OAUTH SOCIAL (GOOGLE E FACEBOOK) - 2026 ==========
    
    /**
     * Login com Google (usando ID Token)
     * Frontend envia o ID Token obtido do Google Identity Services
     * Backend valida o token e cria/atualiza o usuário
     */
    googleLogin: publicProcedure
      .input(z.object({
        idToken: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { socialOAuthService } = await import("./_core/oauth-social");
        const { findOrCreateSocialUser } = await import("./db");
        const { sdk } = await import("./_core/sdk");
        
        try {
          // Validar o ID Token
          const payload = await socialOAuthService.validateGoogleIdToken(input.idToken);
          const userInfo = socialOAuthService.extractGoogleUserInfo(payload);
          
          // Buscar ou criar usuário
          const { user, created } = await findOrCreateSocialUser({
            email: userInfo.email,
            firstName: userInfo.firstName || "User",
            lastName: userInfo.lastName || "",
            avatarUrl: userInfo.picture || "",
            loginMethod: "google",
            socialId: userInfo.id,
          });
          
          if (!user) throw new Error("Falha ao criar/buscar usuário");
          queueAccountWelcomeEmail(user, created);
          
          // Criar sessão JWT
          const sessionToken = await sdk.createSessionToken(user.openId, {
            name: user.firstName || user.name || "",
          });
          
          // Definir cookie de sessão
          const cookieOptions = getSessionCookieOptions(ctx.req);
          ctx.res.cookie(COOKIE_NAME, sessionToken, {
            ...cookieOptions,
            maxAge: 365 * 24 * 60 * 60 * 1000,
          });
          
          return { success: true, user };
        } catch (error: any) {
          console.error("[OAuth] Google login error:", error);
          throw new Error(error.message || "Erro ao fazer login com Google");
        }
      }),
    

    
    // ========== FIM DAS ROTAS OAUTH ==========
    
    requestPasswordReset: publicProcedure
      .input(z.object({ email: z.string().email() }))
      .mutation(async ({ input }) => {
        const { getUserByEmail, getLatestPasswordResetTokenForUser, invalidatePasswordResetTokensForUser, createPasswordResetToken } = await import("./db");
        const { PASSWORD_RESET_RESEND_COOLDOWN_MS, PASSWORD_RESET_TTL_MS, deliverPasswordResetCode, generatePasswordResetCode, hashPasswordResetCode } = await import("./_core/passwordReset");
        const normalizedEmail = input.email.trim().toLowerCase();
        const user = await getUserByEmail(normalizedEmail) || await getUserByEmail(input.email.trim());

        // Não revelar se o e-mail existe. A mesma resposta é usada para contas inexistentes.
        if (!user?.email) return { success: true } as const;

        const latest = await getLatestPasswordResetTokenForUser(user.id);
        if (latest && Date.now() - new Date(latest.createdAt).getTime() < PASSWORD_RESET_RESEND_COOLDOWN_MS) {
          return { success: true } as const;
        }

        await invalidatePasswordResetTokensForUser(user.id);
        const code = generatePasswordResetCode();
        await createPasswordResetToken({
          userId: user.id,
          email: user.email,
          tokenHash: hashPasswordResetCode(code),
          expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
        });
        const delivery = await deliverPasswordResetCode({
          email: user.email,
          phone: user.phone,
          firstName: user.firstName || user.name,
          code,
        });
        if (!delivery.emailSent && !delivery.smsSent) {
          throw new Error("Não foi possível enviar o código agora. Tente novamente mais tarde.");
        }
        return { success: true } as const;
      }),

    resetPassword: publicProcedure
      .input(z.object({
        email: z.string().email(),
        token: z.string().regex(/^\d{6}$/, "O código deve ter 6 dígitos"),
        password: z.string().min(8, "A nova senha deve ter pelo menos 8 caracteres"),
        confirmPassword: z.string().min(8),
      }))
      .mutation(async ({ input }) => {
        if (input.password !== input.confirmPassword) throw new Error("As senhas não correspondem.");
        const { getPasswordResetTokenByHash, incrementPasswordResetTokenAttempts, consumePasswordResetToken, getUserById, invalidatePasswordResetTokensForUser, updateUser } = await import("./db");
        const { hashPasswordResetCode, PASSWORD_RESET_MAX_ATTEMPTS } = await import("./_core/passwordReset");
        const tokenRecord = await getPasswordResetTokenByHash(hashPasswordResetCode(input.token));
        const normalizedEmail = input.email.trim().toLowerCase();
        const validRecord = tokenRecord && tokenRecord.email.toLowerCase() === normalizedEmail && !tokenRecord.usedAt && new Date(tokenRecord.expiresAt).getTime() > Date.now() && tokenRecord.attempts < PASSWORD_RESET_MAX_ATTEMPTS;
        if (!validRecord) {
          if (tokenRecord && tokenRecord.attempts < PASSWORD_RESET_MAX_ATTEMPTS) await incrementPasswordResetTokenAttempts(tokenRecord.id);
          throw new Error("Código inválido, expirado ou já utilizado.");
        }

        const consumed = await consumePasswordResetToken(tokenRecord.id) as any;
        if (!consumed || consumed.affectedRows !== undefined && consumed.affectedRows < 1) {
          throw new Error("Este código já foi utilizado. Solicite um novo código.");
        }
        const user = await getUserById(tokenRecord.userId);
        if (!user || user.email?.toLowerCase() !== normalizedEmail) throw new Error("Não foi possível validar a conta.");
        const bcrypt = await import("bcryptjs");
        const hashedPassword = await bcrypt.hash(input.password, 12);
        await updateUser(user.id, { password: hashedPassword });
        await invalidatePasswordResetTokensForUser(user.id);
        return { success: true } as const;
      }),

    register: publicProcedure
      .input(z.object({
        email: z.string().email(),
        password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres"),
        confirmPassword: z.string().min(8),
        firstName: z.string(),
        lastName: z.string(),
        phone: z.string(),
      }))
      .mutation(async ({ input }) => {
        const { getUserByEmail, createUser } = await import("./db");
        const bcrypt = await import("bcryptjs");
        const normalizedEmail = input.email.trim().toLowerCase();
        
        const existingUser = await getUserByEmail(normalizedEmail);
        if (existingUser) throw new Error("Email ja registrado");
        
        if (input.password !== input.confirmPassword) throw new Error("Senhas nao correspondem");
        
        const hashedPassword = await bcrypt.hash(input.password, 10);
        
        const result = await createUser({
          openId: `local_${normalizedEmail}`,
          email: normalizedEmail,
          password: hashedPassword,
          firstName: input.firstName,
          lastName: input.lastName,
          phone: input.phone,
          loginMethod: "local",
          role: "user",
        });
        
        queueAccountWelcomeEmail({ email: normalizedEmail, firstName: input.firstName }, Boolean(result));

        return { success: true };
      }),
    
    login: publicProcedure
      .input(z.object({
        email: z.string().email(),
        password: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { getUserByEmail } = await import("./db");
        const bcrypt = await import("bcryptjs");
        
        const user = await getUserByEmail(input.email);
        if (!user || !user.password) throw new Error("Email ou senha invalidos");
        
        const isValidPassword = await bcrypt.compare(input.password, user.password);
        if (!isValidPassword) throw new Error("Email ou senha invalidos");
        
        const { sdk } = await import("./_core/sdk");
        const sessionToken = await sdk.createSessionToken(user.openId, {
          name: user.firstName || user.name || "",
        });
        
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, sessionToken, {
          ...cookieOptions,
          maxAge: 365 * 24 * 60 * 60 * 1000,
        });
        
        return { user };
      }),
  }),

  // User Profile
  user: router({
    profile: protectedProcedure.query(async ({ ctx }) => {
      const { getUserById } = await import("./db");
      return getUserById(ctx.user.id);
    }),
    
    updateProfile: protectedProcedure
      .input(z.object({
        firstName: z.string().optional(),
        lastName: z.string().optional(),
        phone: z.string().optional(),
        deliveryAddress: z.string().optional(),
        creatorName: z.string().trim().max(120).optional(),
        creatorAvatarUrl: z.string().url().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { updateUser } = await import("./db");
        return updateUser(ctx.user.id, input);
      }),
    
    updateAvatar: protectedProcedure
      .input(z.object({
        avatarUrl: z.string().url(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { updateUser } = await import("./db");
        return updateUser(ctx.user.id, { avatarUrl: input.avatarUrl });
      }),
    
    gameData: protectedProcedure.query(async ({ ctx }) => {
      const { getUserGameIds } = await import("./db");
      return getUserGameIds(ctx.user.id);
    }),

    listGameIds: protectedProcedure
      .input(z.object({ gameType: z.string().optional() }))
      .query(async ({ input, ctx }) => {
        const { getUserGameIds } = await import("./db");
        return getUserGameIds(ctx.user.id, input.gameType);
      }),

    saveGameId: protectedProcedure
      .input(z.object({
        gameType: z.string(),
        gameId: z.string(),
        gameNickname: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { saveGameId } = await import("./db");
        await saveGameId(ctx.user.id, input.gameType, input.gameId, input.gameNickname);
        return { success: true };
      }),
    
    addGameData: protectedProcedure
      .input(z.object({
        gameType: z.string(),
        gameId: z.string(),
        gameNickname: z.string().optional(),
        isDefault: z.number().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { createUserGameData } = await import("./db");
        return createUserGameData({
          userId: ctx.user.id,
          ...input,
        });
      }),
    
    updateGameData: protectedProcedure
      .input(z.object({
        gameDataId: z.number(),
        gameNickname: z.string().optional(),
        gameId: z.string().optional(),
        isDefault: z.number().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { updateUserGameData } = await import("./db");
        const { gameDataId, ...updateData } = input;
        return updateUserGameData(gameDataId, ctx.user.id, updateData);
      }),
    
    deleteGameData: protectedProcedure
      .input(z.number())
      .mutation(async ({ input, ctx }) => {
        const { deleteUserGameData } = await import("./db");
        return deleteUserGameData(input, ctx.user.id);
      }),
    
    orders: protectedProcedure.query(async ({ ctx }) => {
      const { getUserOrders } = await import("./db");
      const userOrders = await getUserOrders(ctx.user.id);
      return Promise.all(userOrders.map(async (order: any) => ({ ...order, trackingToken: await createOrderTrackingToken(order.id, order.orderNumber) })));
    }),

    affiliate: router({
      stats: protectedProcedure.query(async ({ ctx }) => {
        const { getAffiliateCommissions, getAffiliateWithdrawals, getUserById, getDb } = await import("./db");
        const { orders } = await import("../drizzle/schema");
        const { eq, desc } = await import("drizzle-orm");
        const commissions = await getAffiliateCommissions(ctx.user.id);
        const withdrawals = await getAffiliateWithdrawals(ctx.user.id);
        const user = await getUserById(ctx.user.id);
        const db = await getDb();
        const sales = user?.affiliateCode && db
          ? await db.select({ id: orders.id, orderNumber: orders.orderNumber, totalAmount: orders.totalAmount, status: orders.status, createdAt: orders.createdAt })
            .from(orders)
            .where(eq(orders.affiliateCode, user.affiliateCode))
            .orderBy(desc(orders.createdAt))
            .limit(100)
          : [];

        const totalEarned = commissions
          .filter(c => c.status === "valid")
          .reduce((sum, c) => sum + c.amount, 0);
        
        const pendingCommissions = commissions
          .filter(c => c.status === "pending")
          .reduce((sum, c) => sum + c.amount, 0);

        return {
          balance: user?.affiliateBalance || 0,
          totalEarned,
          pendingCommissions,
          affiliateCode: user?.affiliateCode,
          sales,
          totalSales: sales.length,
          totalSalesAmount: sales.reduce((sum, sale) => sum + sale.totalAmount, 0),
          commissions,
          withdrawals,
        };
      }),

      requestWithdrawal: protectedProcedure
        .input(z.object({
          amount: z.number().int().min(100000), // Mínimo 1000 Kz (100000 centavos)
          paymentMethod: z.string().trim().min(2).max(100),
          paymentDetails: z.string().trim().min(3).max(500),
        }))
        .mutation(async ({ input, ctx }) => {
          const { getDb, updateAffiliateBalance, createAffiliateWithdrawal } = await import("./db");
          const db = await getDb();
          if (!db) throw new Error("Database not available");

          await db.transaction(async (tx) => {
            const { users } = await import("../drizzle/schema");
            const { and, eq, gte } = await import("drizzle-orm");
            const updated = await tx.update(users)
              .set({ affiliateBalance: sql`${users.affiliateBalance} - ${input.amount}` })
              .where(and(eq(users.id, ctx.user.id), gte(users.affiliateBalance, input.amount)));

            if (!updated || ("affectedRows" in updated && updated.affectedRows !== 1)) {
              throw new Error("Saldo insuficiente");
            }

            await createAffiliateWithdrawal({
              affiliateId: ctx.user.id,
              amount: input.amount,
              paymentMethod: input.paymentMethod,
              paymentDetails: input.paymentDetails,
              status: "pending",
            }, tx);
          });

          return { success: true };
        }),
    }),
  }),

  // Public routes
  affiliate: router({
    validateCode: publicProcedure
      .input(z.object({ code: z.string().trim().min(3).max(50) }))
      .query(async ({ input }) => {
        const { getUserByAffiliateCode } = await import("./db");
        const code = input.code.replace(/\s+/g, "").toUpperCase();
        const affiliate = await getUserByAffiliateCode(code);
        return {
          valid: Boolean(affiliate),
          code,
          affiliateName: affiliate ? (affiliate.firstName || affiliate.name || "Afiliado MD") : null,
        };
      }),
  }),

  categories: router({
    list: publicProcedure.query(async () => {
      const { getAllCategories } = await import("./db");
      // Toda categoria ativa faz parte do catálogo público; showOnHome permanece
      // disponível para usos administrativos, mas não oculta categorias novas.
      return getAllCategories();
    }),
  }),

  products: router({
    list: publicProcedure
      .input(z.object({
        categoryId: z.number().optional(),
        isFeatured: z.number().optional(),
      }).optional())
      .query(async ({ input }) => {
        const { getAllProducts } = await import("./db");
        return getAllProducts({ ...input, isActive: 1 });
      }),
    
    getById: publicProcedure
      .input(z.number())
      .query(async ({ input }) => {
        const { getProductById } = await import("./db");
        return getProductById(input);
      }),
    
    getBySlug: publicProcedure
      .input(z.string())
      .query(async ({ input }) => {
        const { getProductBySlug } = await import("./db");
        return getProductBySlug(input);
      }),

    getVariants: publicProcedure
      .input(z.number())
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { productVariants } = await import("../drizzle/schema");
        const { eq, asc } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        return db
          .select()
          .from(productVariants)
          .where(eq(productVariants.productId, input))
          .orderBy(asc(productVariants.sortOrder), asc(productVariants.id));
      }),
  }),

  orders: router({


    createBatch: publicProcedure
      .input(z.object({
        customerName: z.string(),
        customerEmail: z.string().email().optional(),
        customerPhone: z.string(),
        whatsappOptIn: z.boolean().default(false),
        totalAmount: z.number().optional(), 
        paymentMethod: z.enum(["express", "paypay", "unitel", "iban_bai", "iban_bfa", "presencial", "whatsapp"]),
        notes: z.string().optional(),
        usePoints: z.number().int().min(0).default(0),
        useAffiliateBalance: z.number().int().min(0).default(0),
        affiliateCode: z.string().trim().max(50).optional(),
        deliveryAddress: z.string().optional(),
        deliveryDate: z.string().optional(),
        items: z.array(z.object({
          playerId: z.string(),
          playerNickname: z.string().optional(),
          gameName: z.string(),
          productId: z.number().int().positive(),
          variantId: z.number().int().positive().optional(),
          productName: z.string(),
          productPrice: z.number(),
          quantity: z.number().int().min(1).max(99).default(1),
        })).min(1).max(50),
      }))
      .mutation(async ({ input, ctx }) => {
        const { getDb, createOrder, createOrderItem, getOrderByNumber, debitPointsIfSufficient, debitAffiliateBalanceIfSufficient, getUserById, getOrderWithItems } = await import("./db");
        const { notifyOwner } = await import("./_core/notification");
        const { orders, products, productVariants } = await import("../drizzle/schema");
        
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const generateOrderNumber = () => `MD${Math.floor(10000 + Math.random() * 90000)}`;
        const referenceAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ";
        const generatePaymentReference = () => Array.from({ length: 5 }, () => referenceAlphabet[Math.floor(Math.random() * referenceAlphabet.length)]).join("");
        const { eq, inArray } = await import("drizzle-orm");

        let orderNumber = generateOrderNumber();
        let existing = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1);
        let attempts = 0;
        while (existing.length > 0 && attempts < 8) {
          orderNumber = generateOrderNumber();
          existing = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1);
          attempts++;
        }
        if (existing.length > 0) throw new Error("Não foi possível gerar um número de pedido único.");

        let paymentReference = generatePaymentReference();
        let referenceExists = await db.select().from(orders).where(eq(orders.paymentReference, paymentReference)).limit(1);
        attempts = 0;
        while (referenceExists.length > 0 && attempts < 8) {
          paymentReference = generatePaymentReference();
          referenceExists = await db.select().from(orders).where(eq(orders.paymentReference, paymentReference)).limit(1);
          attempts++;
        }
        if (referenceExists.length > 0) throw new Error("Não foi possível gerar uma referência de pagamento única.");
        // O total enviado pelo frontend é apenas informativo. O servidor recalcula
        // produtos, variantes, frete e subtotal a partir do catálogo atual.
        const requestedProductIds = [...new Set(input.items.map((item) => item.productId))];
        const catalogProducts = await db.select().from(products).where(inArray(products.id, requestedProductIds));
        const productById = new Map(catalogProducts.map((product) => [product.id, product]));
        const catalogVariants = await db.select().from(productVariants)
          .where(inArray(productVariants.productId, requestedProductIds));
        const variantById = new Map(catalogVariants.filter((variant) => variant.isActive === 1).map((variant) => [variant.id, variant]));

        const canonicalItems = input.items.map((item) => {
          const product = productById.get(item.productId);
          if (!product || product.isActive !== 1) {
            throw new Error(`O produto ${item.productId} não está disponível.`);
          }

          const variant = item.variantId ? variantById.get(item.variantId) : undefined;
          const productHasActiveVariants = catalogVariants.some((candidate) => candidate.productId === product.id && candidate.isActive === 1);
          if (productHasActiveVariants && !variant) {
            throw new Error(`Selecione uma opção válida para ${product.name}.`);
          }
          if (item.variantId && (!variant || variant.productId !== product.id)) {
            throw new Error(`A opção escolhida para ${product.name} não está disponível.`);
          }

          const canonicalPrice = variant ? variant.price : product.price;
          if (!Number.isInteger(canonicalPrice) || canonicalPrice <= 0) {
            throw new Error(`${product.name} está disponível apenas sob consulta.`);
          }

          return {
            productId: product.id,
            productName: variant ? `${product.name} — ${variant.name}` : product.name,
            productPrice: canonicalPrice,
            quantity: item.quantity,
            gameName: item.gameName,
            playerId: item.playerId,
            playerNickname: item.playerNickname || null,
          };
        });

        const totalShipping = canonicalItems.reduce((total, item) => {
          const product = productById.get(item.productId)!;
          return total + (product.categoryType === "physical" ? Math.max(product.shippingCost || 0, 0) : 0);
        }, 0);
        const baseTotal = canonicalItems.reduce((total, item) => total + item.productPrice * item.quantity, 0) + totalShipping;

        const normalizedAffiliateCode = input.affiliateCode?.replace(/\s+/g, "").toUpperCase() || null;
        const affiliate = normalizedAffiliateCode ? await (async () => {
          const { getUserByAffiliateCode } = await import("./db");
          return getUserByAffiliateCode(normalizedAffiliateCode);
        })() : null;
        if (normalizedAffiliateCode && (!affiliate || affiliate.id === ctx.user?.id)) {
          throw new Error("Código de convite inválido.");
        }

        if ((input.usePoints > 0 || input.useAffiliateBalance > 0) && !ctx.user?.id) {
          throw new Error("É necessário entrar na conta para usar pontos ou saldo afiliado.");
        }

        const currentUser = ctx.user?.id ? await getUserById(ctx.user.id) : null;
        const pointsDiscount = input.usePoints * POINT_VALUE_CENTS; // 1 ponto = 10 Kz (1000 centavos).
        const affiliateBalanceDiscount = input.useAffiliateBalance;
        if (input.usePoints < 0 || input.useAffiliateBalance < 0) {
          throw new Error("Os descontos informados são inválidos.");
        }
        if (input.usePoints > (currentUser?.points || 0)) {
          throw new Error("Saldo de pontos insuficiente.");
        }
        if (input.useAffiliateBalance > (currentUser?.affiliateBalance || 0)) {
          throw new Error("Saldo de afiliado insuficiente.");
        }
        if (pointsDiscount + affiliateBalanceDiscount > baseTotal) {
          throw new Error("Os descontos não podem ultrapassar o total do pedido.");
        }
        const finalTotal = baseTotal - pointsDiscount - affiliateBalanceDiscount;
        const isFullyCoveredByBenefits = finalTotal === 0 && (input.usePoints > 0 || input.useAffiliateBalance > 0);
        const benefitSummary = [
          input.usePoints > 0 ? `Pontos usados: ${input.usePoints} (= ${formatPrice(pointsDiscount)})` : null,
          input.useAffiliateBalance > 0 ? `Saldo afiliado usado: ${formatPrice(input.useAffiliateBalance)}` : null,
          isFullyCoveredByBenefits ? "Pagamento totalmente coberto por benefícios; não aguarda comprovativo" : null,
        ].filter(Boolean).join(" | ");
        
        try {
          await db.transaction(async (tx) => {
            // Débitos condicionais: nenhuma compra concorrente pode levar
            // pontos ou saldo afiliado abaixo de zero.
            if (input.usePoints > 0 && ctx.user?.id) {
              await debitPointsIfSufficient(ctx.user.id, input.usePoints, tx);
            }

            if (input.useAffiliateBalance > 0 && ctx.user?.id) {
              await debitAffiliateBalanceIfSufficient(ctx.user.id, input.useAffiliateBalance, tx);
            }

            await createOrder({
              orderNumber,
              userId: ctx.user?.id ?? null,
              customerName: input.customerName,
              customerEmail: input.customerEmail || null,
              customerPhone: input.customerPhone,
              whatsappOptIn: input.whatsappOptIn ? 1 : 0,
              totalAmount: finalTotal,
              paymentMethod: input.paymentMethod,
              paymentReference: isFullyCoveredByBenefits ? null : paymentReference,
              notes: input.notes || null,
              adminNotes: benefitSummary || null,
              status: isFullyCoveredByBenefits ? "paid" as const : "pending" as const,
              affiliateCode: normalizedAffiliateCode,
              pointsUsed: input.usePoints,
              affiliateBalanceUsed: input.useAffiliateBalance,
              pointsAwarded: 0,
              benefitsReverted: 0,
              // LIMPEZA NA FONTE: Garantimos que campos legados sejam gravados como NULL
              // para evitar que qualquer dado residual apareça como item fantasma.
              ...({
                playerId: null,
                playerNickname: null,
                gameName: null,
                productId: null,
                productName: null,
                productPrice: null,
                quantity: null,
              } as any),
            }, tx);

            const order = await getOrderByNumber(orderNumber, tx);
            if (!order) throw new Error("Erro na transação.");

            if (affiliate && finalTotal > 0) {
              const { affiliateCommissions } = await import("../drizzle/schema");
              await tx.insert(affiliateCommissions).values({
                affiliateId: affiliate.id,
                orderId: order.id,
                amount: Math.floor(finalTotal * 0.10),
                status: "pending",
              });
            }

            for (const item of canonicalItems) {
              await createOrderItem({
                orderId: order.id,
                ...item,
              }, tx);
            }

            // Os pontos ganhos são atribuídos apenas quando o pedido for concluído.
            // A marca pointsAwarded evita duplicidade no fluxo administrativo.
          });

          const createdOrder = await getOrderByNumber(orderNumber);
          if (!createdOrder) throw new Error("O pedido foi criado, mas não foi possível recuperar os seus dados.");
          const trackingToken = await createOrderTrackingToken(createdOrder.id, createdOrder.orderNumber);
          const trackingUrl = buildOrderTrackingUrl(trackingToken);

// As notificações são secundárias: não podem bloquear a resposta de criação do pedido.
			          runInBackground(async () => {
		            try {
		              const order = await getOrderByNumber(orderNumber);
		              if (!order) return;

		              const { getOrderWithItems } = await import("./db");
		              const { notifyOrderStatusSms } = await import("./_core/sms");
		              const { generateEmailSubject, generateEmailHTML } = await import("./_core/emailTemplates");
		              const { sendEmail } = await import("./_core/email");
		              const { formatPrice } = await import("../client/src/const");
		              
		              const fullOrder = await getOrderWithItems(order.id);
		              if (!fullOrder) return;

		              // Disparar notificações em paralelo
		              const notifications = [];

		              // 1. Notificação SMS
              if (input.customerPhone && !isFullyCoveredByBenefits) {
                notifications.push(
                  notifyOrderStatusSms(input.customerPhone, order.orderNumber, "created", trackingUrl)
                    .catch(err => console.error("Erro SMS:", err))
                );
              }

              // WhatsApp transacional do cliente, apenas com autorização explícita.
              if (input.whatsappOptIn && fullOrder.customerPhone) {
                const { sendOrderCreatedWhatsappMessage } = await import("./_core/whatsapp");
                notifications.push(
                  sendOrderCreatedWhatsappMessage({
                    to: fullOrder.customerPhone,
                    customerName: fullOrder.customerName,
                    orderNumber: fullOrder.orderNumber,
                    status: isFullyCoveredByBenefits ? "Pagamento confirmado" : "Aguardando pagamento",
                    totalAmount: formatPrice(fullOrder.totalAmount),
                    trackingUrl,
                  }).catch((err) => console.error("Erro WhatsApp Cliente:", err))
                );
              }

		              // 2. Notificação Admin
		              notifications.push(
		                notifyOwner({
		                  title: `Novo Pedido Recebido - #${fullOrder.orderNumber}`,
                  content: `Um novo pedido foi realizado no site.\n\n` +
                    `Pedido: #${fullOrder.orderNumber}\n` +
                    `Cliente: ${fullOrder.customerName}\n` +
                    `Valor: ${formatPrice(fullOrder.totalAmount)}\n` +
                    `Método: ${fullOrder.paymentMethod}\n` +
                    `${benefitSummary ? `Benefícios usados: ${benefitSummary}\n` : ""}\n` +
                    `Acesse o painel administrativo para mais detalhes.`
		                }).catch(err => console.error("Erro Notificar Admin:", err))
		              );

              // 3. E-mail do afiliado no momento da atribuição.
              if (affiliate) {
                const { notifyAffiliateOfOrder } = await import("./_core/affiliateNotifications");
                notifications.push(
                  notifyAffiliateOfOrder(affiliate, fullOrder as any, "created", Math.floor(Math.max(fullOrder.totalAmount, 0) * 0.10))
                    .catch(err => console.error("Erro Notificar Afiliado:", err))
                );
              }

              // 4. E-mail Cliente
              if (fullOrder.customerEmail) {
		                const emailData: any = {
		                  customerName: fullOrder.customerName,
                          customerPhone: fullOrder.customerPhone,
                          trackingUrl,
		                  orderNumber: fullOrder.orderNumber,
		                  status: fullOrder.status as any,
			                  totalAmount: fullOrder.totalAmount,
			                  paymentMethod: fullOrder.paymentMethod,
			                  paymentReference: fullOrder.paymentReference,
			                  items: fullOrder.items.map((item: any) => ({
			                    productName: item.productName,
			                    productPrice: item.productPrice,
			                    quantity: item.quantity,
			                    gameName: item.gameName,
			                    playerId: item.playerId,
			                    playerNickname: item.playerNickname,
			                    productSubtype: item.productSubtype,
			                    categoryType: item.categoryType,
			                    productImage: item.productImage,
			                  })),
		                };

                const { generateDynamicEmailCopy } = await import("./_core/emailAi");
                const copy = await generateDynamicEmailCopy({
                  kind: "order",
                  recipientName: fullOrder.customerName,
                  orderNumber: fullOrder.orderNumber,
                  status: fullOrder.status,
                  totalAmount: formatPrice(fullOrder.totalAmount),
                  productSummary: fullOrder.items.map((item: any) => item.productName).filter(Boolean).slice(0, 3).join(", "),
                  trackingUrl,
                });
                emailData.customSubject = copy.subject;
                emailData.customIntro = copy.intro;
                emailData.customMessage = copy.message;
                emailData.customCtaLabel = copy.ctaLabel;
                const subject = generateEmailSubject(emailData.status, emailData.orderNumber, emailData.customSubject);
                const html = generateEmailHTML(emailData);

		                notifications.push(
		                  sendEmail({
		                    to: fullOrder.customerEmail as string,
		                    subject,
		                    html,
		                    fromType: 'noreply',
		                  }).catch(err => console.error("Erro Email Cliente:", err))
		                );
		              }

		              await Promise.all(notifications);
			            } catch (asyncError) {
			              console.error("Erro no processamento assíncrono do pedido:", asyncError);
			            }
			          }, "order notifications");
          return { success: true, orderNumber, trackingToken, paymentReference: isFullyCoveredByBenefits ? null : paymentReference, autoPaid: isFullyCoveredByBenefits, status: isFullyCoveredByBenefits ? "paid" : "pending" };
        } catch (error: any) {
          throw new Error(error.message || "Erro no pedido em lote.");
        }
      }),

    resolveTrackingCode: publicProcedure
      .input(z.object({ code: z.string().regex(/^(?!MD)[A-Za-z0-9]{7}$/i, "Código de acompanhamento inválido.") }))
      .query(async ({ input }) => {
        const orderId = await resolveOrderTrackingCode(input.code);
        if (!orderId) return null;
        const { getOrderWithItems } = await import("./db");
        const order = await getOrderWithItems(orderId);
        if (!order) return null;
        return { ...order, trackingToken: input.code };
      }),

    getByNumber: publicProcedure
      .input(z.object({
        orderNumber: z.string().trim().min(4).max(50),
        customerPhone: z.string().trim().min(6).max(50).optional(),
        trackingToken: z.string().min(7).max(1024).optional(),
      }).refine((value) => Boolean(value.customerPhone || value.trackingToken), {
        message: "Informe o telefone usado na compra ou utilize o link seguro do pedido.",
      }))
      .query(async ({ input }) => {
        const { getOrderByNumber, getOrderByNumberWithItems } = await import("./db");
        const order = await getOrderByNumber(input.orderNumber);
        if (!order) return null;
        const tokenValid = await verifyOrderTrackingToken(input.trackingToken, order.id, order.orderNumber);
        if (!tokenValid) {
          if (!input.customerPhone) return null;
          const normalizePhone = (value: string) => value.replace(/\D/g, "");
          if (normalizePhone(order.customerPhone) !== normalizePhone(input.customerPhone)) return null;
        }
        const fullOrder = await getOrderByNumberWithItems(input.orderNumber);
        if (!fullOrder) return null;
        const refreshedTrackingToken = isShortOrderTrackingToken(input.trackingToken)
          ? input.trackingToken
          : await createOrderTrackingToken(order.id, order.orderNumber);
        return { ...fullOrder, trackingToken: refreshedTrackingToken };
      }),

    submitProof: publicProcedure
      .input(z.object({
        orderNumber: z.string().min(4).max(50),
        customerPhone: z.string().trim().min(6).max(50).optional(),
        trackingToken: z.string().min(7).max(1024).optional(),
        fileData: z.string().min(1).max(MAX_PROOF_BASE64_LENGTH),
        fileName: z.string().min(1).max(255),
        mimeType: z.enum(PROOF_MIME_TYPES),
      }).refine((value) => Boolean(value.trackingToken || value.customerPhone), {
        message: "Utilize o link seguro do pedido ou informe o telefone usado na compra.",
      }))
      .mutation(async ({ input }) => {
        const { getOrderByNumber, getOrderWithItems, attachPaymentProof } = await import("./db");
        const order = await getOrderByNumber(input.orderNumber.trim());
        if (!order) throw new Error("Pedido não encontrado.");
        if (order.status !== "pending") throw new Error("Este pedido já não aceita comprovativos.");
        if (order.proofUrl || order.proofUploadedAt) throw new Error("Já recebemos o comprovativo deste pedido. Aguarde a validação da equipa.");

        const tokenValid = await verifyOrderTrackingToken(input.trackingToken, order.id, order.orderNumber);
        if (!tokenValid) {
          const normalizePhone = (value: string) => value.replace(/\D/g, "");
          if (!input.customerPhone || normalizePhone(order.customerPhone) !== normalizePhone(input.customerPhone)) {
            throw new Error("O telefone informado não corresponde a este pedido. Abra o link seguro ou confirme o número usado na compra.");
          }
        }

        const fileBuffer = decodeProofUpload(input.fileData, input.mimeType);
        const safeName = sanitizeUploadFilename(input.fileName);
        const { storagePut } = await import("./storage");
        const { key, url } = await storagePut(`payment-proofs/${order.orderNumber}/${randomUUID()}-${safeName}`, fileBuffer, input.mimeType);
        await attachPaymentProof(order.id, { url, fileKey: key, fileName: safeName, mimeType: input.mimeType });

        const refreshed = await getOrderWithItems(order.id);
        if (refreshed?.customerEmail) {
          const { sendEmail } = await import("./_core/email");
          const { generateEmailSubject, generateEmailHTML } = await import("./_core/emailTemplates");
          await sendEmail({
            to: refreshed.customerEmail,
            subject: generateEmailSubject("pending", refreshed.orderNumber),
            html: generateEmailHTML({
              customerName: refreshed.customerName,
              customerPhone: refreshed.customerPhone,
              trackingUrl: buildOrderTrackingUrl(await createOrderTrackingToken(refreshed.id, refreshed.orderNumber)),
              orderNumber: refreshed.orderNumber,
              status: "pending",
              totalAmount: refreshed.totalAmount,
              paymentMethod: refreshed.paymentMethod,
              paymentReference: refreshed.paymentReference,
              items: refreshed.items.map((item: any) => ({
                productName: item.productName,
                gameName: item.gameName,
                quantity: item.quantity,
                productPrice: item.productPrice,
                playerId: item.playerId || undefined,
	                playerNickname: item.playerNickname || undefined,
                productImage: item.productImage,
	              })),
	            }),
	            fromType: 'noreply',
	          }).catch((error) => console.error("[Orders] E-mail após comprovativo:", error));
        }

        return { success: true, orderNumber: order.orderNumber, status: "pending", proofUrl: url };
      }),
  }),

  favorites: router({
    listIds: protectedProcedure.query(async ({ ctx }) => {
      const { getUserFavoriteProductIds } = await import("./db");
      return getUserFavoriteProductIds(ctx.user.id);
    }),
    list: protectedProcedure.query(async ({ ctx }) => {
      const { getUserFavoriteProducts } = await import("./db");
      return getUserFavoriteProducts(ctx.user.id);
    }),
    toggle: protectedProcedure
      .input(z.object({ productId: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        const { getProductById, getUserFavoriteProductIds, addProductFavorite, removeProductFavorite } = await import("./db");
        const product = await getProductById(input.productId);
        if (!product || product.isActive !== 1) throw new Error("Produto não disponível.");
        const favoriteIds = await getUserFavoriteProductIds(ctx.user.id);
        const isFavorite = favoriteIds.includes(input.productId);
        if (isFavorite) await removeProductFavorite(ctx.user.id, input.productId);
        else await addProductFavorite(ctx.user.id, input.productId);
        return { favorite: !isFavorite };
      }),
  }),

  admin: router({
    notifications: router({
      sendSms: adminProcedure
        .input(z.object({
          phoneNumber: z.string(),
          messageBody: z.string(),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { sendSms } = await import("./_core/sms");
          return sendSms(input.phoneNumber, input.messageBody);
        }),

      sendBulkSms: adminProcedure
        .input(z.object({
          contacts: z.array(z.object({
            name: z.string().optional(),
            phone: z.string(),
          })),
          messageTemplate: z.string(),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { sendSms } = await import("./_core/sms");
          const results = await Promise.all(input.contacts.map(async (contact) => {
            let message = input.messageTemplate;
            if (contact.name) {
              message = message.replace(/{{nome}}/g, contact.name);
            }
            const success = await sendSms(contact.phone, message);
            return { phone: contact.phone, success };
          }));
          return results;
        }),

      sendEmail: adminProcedure
        .input(z.object({
          to: z.string().email(),
          subject: z.string().min(1),
          htmlBody: z.string().min(1),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { sendEmailDetailed } = await import("./_core/email");
          const result = await sendEmailDetailed({ to: input.to, subject: input.subject, html: input.htmlBody, fromType: 'support' });
          if (!result.success) throw new Error(result.error || "Falha ao enviar e-mail pela API Resend.");
          return result;
        }),

      testEmail: adminProcedure
        .input(z.object({ to: z.string().email() }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { sendEmailDetailed } = await import("./_core/email");
          const result = await sendEmailDetailed({
            to: input.to,
            subject: "[TESTE MD RECARGAS] Confirmação Resend API",
            text: "Teste de entrega via Resend API iniciado pelo painel administrativo da MD Recargas.",
            html: "<p>Teste de entrega via <strong>Resend API</strong> iniciado pelo painel administrativo da <strong>MD Recargas</strong>.</p>",
            fromType: 'support',
          });
          if (!result.success) throw new Error(result.error || "Falha ao enviar e-mail de teste.");
          return result;
        }),

      getEmailStatus: adminProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getEmailConfigStatus, checkEmailService } = await import("./_core/email");
        const config = getEmailConfigStatus();
        const verification = config.configured ? await checkEmailService() : { success: false, error: config.issue, code: "CONFIGURATION" };
        return { ...config, smtpReachable: verification.success, diagnosis: verification.error, smtpCode: verification.code };
      }),

      listEmailTemplates: adminProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { emailTemplates } = await import("../drizzle/schema");
        const { asc } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        try {
          return await db.select().from(emailTemplates).orderBy(asc(emailTemplates.audience), asc(emailTemplates.name));
        } catch (error) {
          console.warn("[EmailTemplates] Campos de IA ainda não migrados; usando colunas legadas.", error);
          return db.select({ id: emailTemplates.id, slug: emailTemplates.slug, name: emailTemplates.name, audience: emailTemplates.audience, subjectTemplate: emailTemplates.subjectTemplate, introTemplate: emailTemplates.introTemplate, messageTemplate: emailTemplates.messageTemplate, ctaLabel: emailTemplates.ctaLabel, isActive: emailTemplates.isActive, createdAt: emailTemplates.createdAt, updatedAt: emailTemplates.updatedAt }).from(emailTemplates).orderBy(asc(emailTemplates.audience), asc(emailTemplates.name));
        }
      }),

      generateEmailTemplate: adminProcedure
        .input(z.object({
          audience: z.enum(["customer", "affiliate", "recovery"]),
          name: z.string().trim().min(3).max(160),
          objective: z.string().trim().min(5).max(500),
          facts: z.string().trim().max(1000).optional(),
          tone: z.string().trim().max(80).default("profissional, claro e gamer"),
          prompt: z.string().trim().max(12000).optional(),
          heroImageUrl: z.string().trim().max(500).optional(),
          secondaryImageUrl: z.string().trim().max(500).optional(),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { generateMarketingDraft } = await import("./_core/marketingAi");
          const { renderGeneratedMarketingCampaignHTML } = await import("./_core/emailTemplates");
          const prompt = input.prompt?.trim() || `Crie um novo template HTML de e-mail para a MD Recargas. Nome do modelo: ${input.name}. Objetivo: ${input.objective}. Factos confirmados: ${input.facts || "nenhum facto adicional"}. Tom: ${input.tone}. Gere texto e HTML responsivo, profissional e variado, mantendo o visual gamer da loja.`;
          const draft = await generateMarketingDraft({ audience: input.audience === "affiliate" ? "affiliate" : "marketing", objective: input.objective, offer: input.facts, tone: input.tone, language: "pt-AO", prompt });
          const previewData = { recipientName: input.audience === "affiliate" ? "Afiliado MD" : "Cliente MD", subject: draft.subject, preheader: draft.preheader, body: draft.body, ctaLabel: draft.ctaLabel, ctaUrl: input.audience === "affiliate" ? "https://recargas.morasio.online/afiliados" : "https://recargas.morasio.online/produtos", heroImageUrl: input.heroImageUrl, secondaryImageUrl: input.secondaryImageUrl };
          return { ...draft, prompt, previewHtml: renderGeneratedMarketingCampaignHTML(previewData, draft.html) };
        }),

      upsertEmailTemplate: adminProcedure
        .input(z.object({
          slug: z.string().trim().min(3).max(100),
          name: z.string().trim().min(3).max(160),
          audience: z.enum(["customer", "affiliate", "recovery"]),
          subjectTemplate: z.string().trim().min(3).max(500),
          introTemplate: z.string().trim().min(3).max(1000),
          messageTemplate: z.string().trim().min(3).max(1500),
          ctaLabel: z.string().trim().min(2).max(80),
          promptTemplate: z.string().max(12000).optional(),
          htmlTemplate: z.string().max(36000).optional(),
          isActive: z.number().int().min(0).max(1).default(1),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { emailTemplates } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          const existing = await db.select({ id: emailTemplates.id }).from(emailTemplates).where(eq(emailTemplates.slug, input.slug)).limit(1);
          if (existing[0]) {
            await db.update(emailTemplates).set({ ...input, updatedAt: new Date() }).where(eq(emailTemplates.id, existing[0].id));
          } else {
            await db.insert(emailTemplates).values(input);
          }
          return { success: true, slug: input.slug };
        }),

      runPendingRecovery: adminProcedure
        .input(z.object({ limit: z.number().int().min(1).max(100).default(30) }).optional())
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { runPendingOrderRecovery } = await import("./_core/orderRecovery");
          return runPendingOrderRecovery(input?.limit || 30);
        }),

      listAffiliates: adminProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getAllUsers } = await import("./db");
        const users = await getAllUsers();
        return users.filter((user: any) => Boolean(user.affiliateCode) && Boolean(user.email)).map((user: any) => ({
          id: user.id,
          name: user.firstName || user.name || "Afiliado MD",
          email: user.email,
          phone: user.phone || null,
          affiliateCode: user.affiliateCode,
          affiliateBalance: user.affiliateBalance || 0,
        }));
      }),

      generateAffiliateEmailDraft: adminProcedure
        .input(z.object({
          objective: z.string().trim().min(5).max(500),
          offer: z.string().trim().max(500).optional(),
          product: z.string().trim().max(250).optional(),
          tone: z.string().trim().max(80).default("profissional e próximo"),
          recipientName: z.string().trim().max(120).optional(),
          affiliateCode: z.string().trim().max(80).optional(),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { generateMarketingDraft } = await import("./_core/marketingAi");
          return generateMarketingDraft({ ...input, audience: "affiliate", language: "pt-AO" });
        }),

      sendAffiliateEmailCampaign: adminProcedure
        .input(z.object({
          affiliateIds: z.array(z.number().int().positive()).min(1).max(200),
          subject: z.string().trim().min(1).max(120),
          preheader: z.string().trim().max(180).optional(),
          body: z.string().trim().min(1).max(3000),
          ctaLabel: z.string().trim().min(1).max(60),
          heroImageUrl: z.string().trim().max(500).optional(),
          secondaryImageUrl: z.string().trim().max(500).optional(),
          generatedHtml: z.string().max(36000).optional(),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getAllUsers } = await import("./db");
          const { sendEmailDetailed } = await import("./_core/email");
          const { renderGeneratedMarketingCampaignHTML, generateMarketingCampaignText } = await import("./_core/emailTemplates");
          const users = await getAllUsers();
          const selected = users.filter((user: any) => input.affiliateIds.includes(user.id) && user.affiliateCode && user.email);
          const results = [];
          for (const affiliate of selected) {
            const data = {
              recipientName: affiliate.firstName || affiliate.name || "Afiliado MD",
              subject: input.subject,
              preheader: input.preheader,
              body: `${input.body}\n\nCódigo de afiliado: ${affiliate.affiliateCode}`,
              ctaLabel: input.ctaLabel,
              ctaUrl: "https://recargas.morasio.online/afiliados",
              heroImageUrl: input.heroImageUrl,
              secondaryImageUrl: input.secondaryImageUrl,
            };
            const result = await sendEmailDetailed({
              to: affiliate.email,
              subject: input.subject,
              text: generateMarketingCampaignText(data),
              html: renderGeneratedMarketingCampaignHTML(data, input.generatedHtml),
              fromType: "noreply",
            });
            results.push({ affiliateId: affiliate.id, email: affiliate.email, success: result.success, error: result.error });
          }
          return { total: results.length, sent: results.filter((item) => item.success).length, failed: results.filter((item) => !item.success).length, results };
        }),

      previewAffiliateEmail: adminProcedure
        .input(z.object({
          affiliateId: z.number().int().positive().optional(),
          subject: z.string().trim().min(1).max(120),
          preheader: z.string().trim().max(180).optional(),
          body: z.string().trim().min(1).max(3000),
          ctaLabel: z.string().trim().min(1).max(60),
          heroImageUrl: z.string().trim().max(500).optional(),
          secondaryImageUrl: z.string().trim().max(500).optional(),
          generatedHtml: z.string().max(36000).optional(),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getAllUsers } = await import("./db");
          const { renderGeneratedMarketingCampaignHTML, generateMarketingCampaignText } = await import("./_core/emailTemplates");
          const users = await getAllUsers();
          const affiliate = users.find((user: any) => (!input.affiliateId || user.id === input.affiliateId) && user.affiliateCode) as any;
          const data = {
            recipientName: affiliate?.firstName || affiliate?.name || "Afiliado MD",
            subject: input.subject,
            preheader: input.preheader,
            body: `${input.body}\n\nCódigo de afiliado: ${affiliate?.affiliateCode || "MD-DEMO"}`,
            ctaLabel: input.ctaLabel,
            ctaUrl: "https://recargas.morasio.online/afiliados",
            heroImageUrl: input.heroImageUrl,
            secondaryImageUrl: input.secondaryImageUrl,
          };
          return { html: renderGeneratedMarketingCampaignHTML(data, input.generatedHtml), text: generateMarketingCampaignText(data) };
        }),

      getOrderData: adminProcedure
        .input(z.object({
          orderNumber: z.string(),
        }))
        .query(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getOrderByNumberWithItems } = await import("./db");
          const order = await getOrderByNumberWithItems(input.orderNumber);
          if (!order) throw new Error("Pedido não encontrado");
          return {
            customerName: order.customerName,
            customerEmail: order.customerEmail,
            customerPhone: order.customerPhone,
            trackingUrl: buildOrderTrackingUrl(await createOrderTrackingToken(order.id, order.orderNumber)),
            orderNumber: order.orderNumber,
            status: order.status,
            totalAmount: order.totalAmount,
            items: order.items.map(item => ({
              productName: item.productName,
              quantity: item.quantity,
              price: item.productPrice,
              gameName: item.gameName,
              playerId: item.playerId,
              playerNickname: item.playerNickname,
              productSubtype: item.productSubtype,
              categoryType: item.categoryType,
              productImage: item.productImage,
            })),
            paymentMethod: order.paymentMethod,
            createdAt: order.createdAt,
            deliveryAddress: order.deliveryAddress,
          };
        }),

      getSmsConfig: adminProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getTelcoSmsApiKey } = await import("./_core/sms");
        return getTelcoSmsApiKey();
      }),

      saveSmsConfig: adminProcedure
        .input(z.object({
          apiKey: z.string(),
          balanceKey: z.string().optional(),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { saveTelcoSmsApiKey } = await import("./_core/sms");
          return saveTelcoSmsApiKey(input.apiKey, input.balanceKey);
        }),

      checkSmsBalance: adminProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { checkSmsBalance } = await import("./_core/sms");
        return checkSmsBalance();
      }),

      getMarketingData: adminProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getAllLeads } = await import("./db_marketing");
        const leads = await getAllLeads();
        return leads;
      }),

      importMarketingContacts: adminProcedure
        .input(z.array(z.object({
          name: z.string().trim().max(255).optional(),
          email: z.string().trim().max(320).optional(),
          phone: z.string().trim().max(50).optional(),
        })).min(1).max(500))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { importManualLeads } = await import("./db_marketing");
          return importManualLeads(input);
        }),

      deleteMarketingContact: adminProcedure
        .input(z.object({ id: z.string().regex(/^manual_\d+$/) }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { deleteManualLead } = await import("./db_marketing");
          await deleteManualLead(Number(input.id.replace("manual_", "")));
          return { success: true };
        }),
    }),
    // Products management
    products: router({
      list: adminProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getAllProducts } = await import("./db");
        return getAllProducts();
      }),
      exportActive: adminProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");

        const { getDb } = await import("./db");
        const { products, categories, productVariants } = await import("../drizzle/schema");
        const { eq, inArray, asc } = await import("drizzle-orm");
        const db = await getDb();

        if (!db) {
          throw new Error("Base de dados indisponível. Não foi possível exportar os produtos.");
        }

        const activeProducts = await db
          .select()
          .from(products)
          .where(eq(products.isActive, 1))
          .orderBy(asc(products.name), asc(products.id));

        if (activeProducts.length === 0) return [];

        const [categoryRows, variantRows] = await Promise.all([
          db.select({ id: categories.id, name: categories.name }).from(categories),
          db
            .select({
              id: productVariants.id,
              productId: productVariants.productId,
              name: productVariants.name,
              sku: productVariants.sku,
              price: productVariants.price,
              originalPrice: productVariants.originalPrice,
              description: productVariants.description,
              isActive: productVariants.isActive,
              sortOrder: productVariants.sortOrder,
            })
            .from(productVariants)
            .where(inArray(productVariants.productId, activeProducts.map((product) => product.id)))
            .orderBy(asc(productVariants.productId), asc(productVariants.sortOrder), asc(productVariants.id)),
        ]);

        const categoryNameById = new Map(categoryRows.map((category) => [category.id, category.name] as const));
        const variantsByProductId = new Map<number, Array<(typeof variantRows)[number]>>();

        for (const variant of variantRows) {
          const productVariantsList = variantsByProductId.get(variant.productId) ?? [];
          productVariantsList.push(variant);
          variantsByProductId.set(variant.productId, productVariantsList);
        }

        return activeProducts.map((product) => ({
          ...product,
          categoryName: categoryNameById.get(product.categoryId) ?? "",
          variants: variantsByProductId.get(product.id) ?? [],
        }));
      }),
      
      create: adminProcedure
        .input(z.object({
          categoryId: z.number(),
          name: z.string(),
          slug: z.string(),
          description: z.string().optional(),
          shortDescription: z.string().optional(),
          imageUrl: z.string().optional(),
          price: z.number(),
          originalPrice: z.number().optional(),
          bonus: z.string().optional(),
          isActive: z.number().default(1),
          isFeatured: z.number().default(0),
          isDynamic: z.number().default(0),
          // Novos campos
          categoryType: z.enum(["digital", "physical"]).default("digital"),
          productSubtype: z.enum(["physical", "digital_game", "digital_other"]).default("digital_game"),
          requiresPlayerId: z.number().int().min(0).max(1).default(0),
          subCategory: z.string().optional(),
          shippingCost: z.number().default(0),
          additionalImages: z.array(z.string()).optional(),
          videoUrl: z.string().optional(),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { products } = await import("../drizzle/schema");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.insert(products).values(input);
        }),
      
      update: adminProcedure
        .input(z.object({
          id: z.number(),
          data: z.object({
            categoryId: z.number().optional(),
            name: z.string().optional(),
            slug: z.string().optional(),
            description: z.string().optional(),
            shortDescription: z.string().optional(),
            imageUrl: z.string().optional(),
            price: z.number().optional(),
            originalPrice: z.number().optional(),
            bonus: z.string().optional(),
            isActive: z.number().optional(),
            isFeatured: z.number().optional(),
            isDynamic: z.number().optional(),
            // Novos campos
            categoryType: z.enum(["digital", "physical"]).optional(),
            productSubtype: z.enum(["physical", "digital_game", "digital_other"]).optional(),
            requiresPlayerId: z.number().int().min(0).max(1).optional(),
            subCategory: z.string().optional(),
            shippingCost: z.number().optional(),
            additionalImages: z.array(z.string()).optional(),
            videoUrl: z.string().optional(),
          }),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { products } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.update(products).set(input.data).where(eq(products.id, input.id));
        }),
      
      delete: adminProcedure
        .input(z.number())
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { products } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.delete(products).where(eq(products.id, input));
        }),
      
	      uploadImage: adminProcedure
        .input(z.object({
          fileData: z.string().min(1).max(MAX_PROOF_BASE64_LENGTH),
          fileName: z.string().trim().min(1).max(255),
          mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { storagePut } = await import("./storage");
          const buffer = decodeProofUpload(input.fileData, input.mimeType);
          const safeName = sanitizeUploadFilename(input.fileName);
          const timestamp = Date.now();
          const random = Math.floor(Math.random() * 10000);
          const fileKey = `products/${timestamp}-${random}-${safeName}`;
          const { url } = await storagePut(fileKey, buffer, input.mimeType);
          return { url, fileKey };
        }),

      uploadAdditionalMedia: adminProcedure
        .input(z.object({
          fileData: z.string().min(1).max(14_000_000),
          fileName: z.string().trim().min(1).max(255),
          mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"]),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { storagePut } = await import("./storage");
          const buffer = Buffer.from(input.fileData, "base64");
          if (!buffer.length || buffer.length > 10 * 1024 * 1024 || buffer.toString("base64") !== input.fileData) {
            throw new Error("Ficheiro inválido ou acima do limite de 10 MB.");
          }
          if (input.mimeType.startsWith("image/")) {
            decodeProofUpload(input.fileData, input.mimeType);
          } else if (input.mimeType === "video/mp4") {
            if (buffer.length < 12 || buffer.toString("ascii", 4, 8) !== "ftyp") throw new Error("O conteúdo não é um vídeo MP4 válido.");
          } else if (input.mimeType === "video/webm") {
            if (buffer.length < 4 || !buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) throw new Error("O conteúdo não é um vídeo WebM válido.");
          }
          const safeName = sanitizeUploadFilename(input.fileName);
          const timestamp = Date.now();
          const random = Math.floor(Math.random() * 10000);
          const fileKey = `products/additional/${timestamp}-${random}-${safeName}`;
          const { url } = await storagePut(fileKey, buffer, input.mimeType);
          return { url, fileKey };
        }),    }),

    // Product Variants management
    variants: router({
      listByProduct: adminProcedure
        .input(z.number())
        .query(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { productVariants } = await import("../drizzle/schema");
          const { eq, asc } = await import("drizzle-orm");
          const db = await getDb();
          if (!db) return [];
          return db
            .select()
            .from(productVariants)
            .where(eq(productVariants.productId, input))
            .orderBy(asc(productVariants.sortOrder), asc(productVariants.id));
        }),

      create: adminProcedure
        .input(z.object({
          productId: z.number(),
          name: z.string(),
          sku: z.string().optional(),
          price: z.number(),
          originalPrice: z.number().optional(),
          description: z.string().optional(),
          isActive: z.number().default(1),
          sortOrder: z.number().default(0),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { productVariants } = await import("../drizzle/schema");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.insert(productVariants).values(input);
        }),

      update: adminProcedure
        .input(z.object({
          id: z.number(),
          data: z.object({
            name: z.string().optional(),
            sku: z.string().optional(),
            price: z.number().optional(),
            originalPrice: z.number().optional(),
            description: z.string().optional(),
            isActive: z.number().optional(),
            sortOrder: z.number().optional(),
          }),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { productVariants } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.update(productVariants).set(input.data).where(eq(productVariants.id, input.id));
        }),

      delete: adminProcedure
        .input(z.number())
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { productVariants } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.delete(productVariants).where(eq(productVariants.id, input));
        }),

      createBatch: adminProcedure
        .input(z.object({
          productId: z.number(),
          variants: z.array(z.object({
            name: z.string(),
            sku: z.string().optional(),
            price: z.number(),
            originalPrice: z.number().optional(),
            description: z.string().optional(),
            isActive: z.number().default(1),
            sortOrder: z.number().default(0),
          })),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { productVariants } = await import("../drizzle/schema");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          const rows = input.variants.map((v) => ({ ...v, productId: input.productId }));
          if (rows.length === 0) return { count: 0 };
          await db.insert(productVariants).values(rows);
          return { count: rows.length };
        }),

      deleteByProduct: adminProcedure
        .input(z.number())
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { productVariants } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.delete(productVariants).where(eq(productVariants.productId, input));
        }),

      deleteMany: adminProcedure
        .input(z.array(z.number()))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          if (input.length === 0) return { count: 0 };
          const { getDb } = await import("./db");
          const { productVariants } = await import("../drizzle/schema");
          const { inArray } = await import("drizzle-orm");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          await db.delete(productVariants).where(inArray(productVariants.id, input));
          return { count: input.length };
        }),
    }),
    
    // Categories management
    categories: router({
      list: adminProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { categories } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) return [];
        return db.select().from(categories);
      }),
      
	      create: adminProcedure
	        .input(z.object({
	          name: z.string(),
	          slug: z.string(),
	          description: z.string().optional(),
	          imageUrl: z.string().optional(),
	          isActive: z.number().default(1),
	          showOnHome: z.number().default(1),
	        }))
	        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { categories } = await import("../drizzle/schema");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.insert(categories).values(input);
        }),
      
	      update: adminProcedure
	        .input(z.object({
	          id: z.number(),
	          data: z.object({
	            name: z.string().optional(),
	            slug: z.string().optional(),
	            description: z.string().optional(),
	            imageUrl: z.string().optional(),
	            isActive: z.number().optional(),
	            showOnHome: z.number().optional(),
	          }),
	        }))
	        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { categories } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.update(categories).set(input.data).where(eq(categories.id, input.id));
        }),
      
      delete: adminProcedure
        .input(z.number())
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { categories } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.delete(categories).where(eq(categories.id, input));
        }),
    }),
    
    // Settings management
    settings: router({
      get: adminProcedure
        .input(z.string())
        .query(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getSetting } = await import("./db");
          return getSetting(input);
        }),
      
      upsert: adminProcedure
        .input(z.object({
          key: z.string(),
          value: z.string(),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { upsertSetting } = await import("./db");
          await upsertSetting(input.key, input.value);
          return { success: true };
        }),
      
      getCtaBannerImage: publicProcedure.query(async () => {
        const { getSetting } = await import("./db");
        const value = await getSetting("cta_banner_image");
        return { imageUrl: value || null };
      }),
      getInvoiceCompanyInfo: publicProcedure.query(async () => {
        const { getSetting } = await import("./db");
        const customLogo = await getSetting("invoice_logo");
        return {
          company: {
            ...COMPANY_INFO,
            logo: customLogo || COMPANY_INFO.logo,
          },
        };
      }),
      
      setCtaBannerImage: adminProcedure
        .input(z.object({
          imageUrl: z.string().url(),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { upsertSetting } = await import("./db");
          await upsertSetting("cta_banner_image", input.imageUrl);
          return { success: true };
        }),
      
      removeCtaBannerImage: adminProcedure.mutation(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { upsertSetting } = await import("./db");
        await upsertSetting("cta_banner_image", "");
        return { success: true };
      }),
    }),

    // Orders management
    orders: router({
      list: adminProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getAllOrders } = await import("./db");
        return getAllOrders();
      }),

      stats: adminProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { orders } = await import("../drizzle/schema");
        const { sql, or, eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        
        const [stats] = await db.select({
          totalOrders: sql<number>`count(*)`,
          totalRevenue: sql<number>`sum(case when status in ('completed', 'paid') then totalAmount else 0 end)`,
          pendingOrders: sql<number>`sum(case when status = 'pending' then 1 else 0 end)`,
          completedOrders: sql<number>`sum(case when status = 'completed' then 1 else 0 end)`,
        }).from(orders);

        return {
          totalOrders: Number(stats.totalOrders) || 0,
          totalRevenue: Number(stats.totalRevenue) || 0,
          pendingOrders: Number(stats.pendingOrders) || 0,
          completedOrders: Number(stats.completedOrders) || 0,
        };
      }),
      
	      updateStatus: adminProcedure
	        .input(z.object({
	          orderId: z.number(),
	          status: z.enum(["pending", "paid", "processing", "completed", "cancelled", "refunded"]),
	          adminNotes: z.string().optional(),
	        }))
	        .mutation(async ({ input, ctx }) => {
	          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
	          const { updateOrderStatus, getOrderWithItems, getUserByAffiliateCode, updateAffiliateBalance, updatePoints, getDb } = await import("./db");
	          const { affiliateCommissions, orders } = await import("../drizzle/schema");
	          const { eq, and } = await import("drizzle-orm");
		          const { sendEmail, sendAdminEmail } = await import("./_core/email");
		          const { generateEmailSubject, generateEmailHTML } = await import("./_core/emailTemplates");
		          const { formatPrice } = await import("../client/src/const");
	          
	          const db = await getDb();
	          if (!db) throw new Error("Database not available");
	
			          await updateOrderStatus(input.orderId, input.status, input.adminNotes);
			          
			          // Aguardar notificações e comissões para garantir a execução antes da resposta.
			          await (async () => {
			            try {
			              const order = await getOrderWithItems(input.orderId);
			              if (!order) return;

			              const tasks = [];
                      const statusTrackingToken = await createOrderTrackingToken(order.id, order.orderNumber);
                      const statusTrackingUrl = buildOrderTrackingUrl(statusTrackingToken);

			              // 1. Notificação SMS (Conclusão)
			              if (input.status === "completed" && order.customerPhone) {
			                const { notifyOrderStatusSms } = await import("./_core/sms");
			                tasks.push(notifyOrderStatusSms(order.customerPhone, order.orderNumber, "completed", statusTrackingUrl).catch(err => console.error("Erro SMS:", err)));
			              }

              // 2. Notificação E-mail Cliente (Template Rico + copy dinâmica)
              if (order.customerEmail) {
				                const emailData: any = {
			                  customerName: order.customerName,
                              customerPhone: order.customerPhone,
                              trackingUrl: statusTrackingUrl,
			                  orderNumber: order.orderNumber,
			                  status: input.status as any,
			                  totalAmount: order.totalAmount,
			                  paymentMethod: order.paymentMethod,
			                  paymentReference: order.paymentReference,
			                  items: order.items.map((item: any) => ({
				                    productName: item.productName,
				                    productPrice: item.productPrice,
				                    quantity: item.quantity,
				                    gameName: item.gameName,
				                    playerId: item.playerId,
				                    playerNickname: item.playerNickname,
				                    productSubtype: item.productSubtype,
				                    categoryType: item.categoryType,
			                    productImage: item.productImage,
				                  })),
			                };
                const { generateDynamicEmailCopy } = await import("./_core/emailAi");
                const copy = await generateDynamicEmailCopy({
                  kind: "order",
                  recipientName: order.customerName,
                  orderNumber: order.orderNumber,
                  status: input.status,
                  totalAmount: formatPrice(order.totalAmount),
                  productSummary: order.items.map((item: any) => item.productName).filter(Boolean).slice(0, 3).join(", "),
                  trackingUrl: emailData.trackingUrl,
                });
                emailData.customSubject = copy.subject;
                emailData.customIntro = copy.intro;
                emailData.customMessage = copy.message;
                emailData.customCtaLabel = copy.ctaLabel;
                tasks.push(sendEmail({
                  to: order.customerEmail as string,
                  subject: generateEmailSubject(emailData.status, emailData.orderNumber, emailData.customSubject),
                  html: generateEmailHTML(emailData),
                  fromType: 'noreply',
                }).catch(err => console.error("Erro Email Cliente:", err)));
			              }

			              // 3. Notificação Admin
			              tasks.push(sendAdminEmail({
			                subject: `Status Alterado - Pedido #${order.orderNumber}`,
			                text: `O status do pedido #${order.orderNumber} foi alterado para: ${input.status}.\n\n` +
			                  `Cliente: ${order.customerName}\n` +
			                  `Valor: ${formatPrice(order.totalAmount)}\n` +
			                  `Admin: ${ctx.user.email || 'Sistema'}`,
			                html: `<p>O status do pedido <strong>#${order.orderNumber}</strong> foi alterado para: <strong>${input.status}</strong>.</p>` +
			                  `<p>Cliente: ${order.customerName}</p>` +
			                  `<p>Valor: ${formatPrice(order.totalAmount)}</p>`
			              }).catch(err => console.error("Erro Notificar Admin:", err)));

              // 5. Benefícios e afiliados: toda alteração é idempotente e transacional.
              const benefitsAndAffiliateTask = db.transaction(async (tx) => {
                if (order.status === "completed") {
                  if (order.userId && !order.pointsAwarded) {
                    const pointsToEarn = Math.floor(Math.max(order.totalAmount, 0) / POINTS_EARN_THRESHOLD_CENTS) * 1; // 1 ponto por cada 1.000 Kz.
                    if (pointsToEarn > 0) {
                      await updatePoints(order.userId, pointsToEarn, tx);
                      await tx.update(orders).set({ pointsAwarded: pointsToEarn }).where(eq(orders.id, order.id));
                    }
                  }

                  if (order.affiliateCode) {
                    const affiliate = await getUserByAffiliateCode(order.affiliateCode);
                    if (affiliate && affiliate.id !== order.userId) {
                      const commissionAmount = Math.floor(Math.max(order.totalAmount, 0) * 0.10);
                      const existing = await tx.select().from(affiliateCommissions)
                        .where(eq(affiliateCommissions.orderId, order.id));

                      if (existing.length === 0 && commissionAmount > 0) {
                        await tx.insert(affiliateCommissions).values({
                          affiliateId: affiliate.id,
                          orderId: order.id,
                          amount: commissionAmount,
                          status: "valid",
                        });
                        await updateAffiliateBalance(affiliate.id, commissionAmount, tx);
                      } else if (existing.length > 0 && existing[0].status !== "valid" && commissionAmount > 0) {
                        await tx.update(affiliateCommissions)
                          .set({ status: "valid", amount: commissionAmount, updatedAt: new Date() })
                          .where(eq(affiliateCommissions.id, existing[0].id));
                        await updateAffiliateBalance(affiliate.id, commissionAmount, tx);
                      }
                    }
                  }
                }

                if (["cancelled", "refunded"].includes(order.status) && !order.benefitsReverted) {
                  if (order.userId && order.pointsUsed > 0) {
                    await updatePoints(order.userId, order.pointsUsed, tx);
                  }
                  if (order.userId && order.pointsAwarded > 0) {
                    await updatePoints(order.userId, -order.pointsAwarded, tx);
                  }
                  if (order.userId && order.affiliateBalanceUsed > 0) {
                    await updateAffiliateBalance(order.userId, order.affiliateBalanceUsed, tx);
                  }

                  if (order.affiliateCode) {
                    const affiliate = await getUserByAffiliateCode(order.affiliateCode);
                    const existing = await tx.select().from(affiliateCommissions)
                      .where(eq(affiliateCommissions.orderId, order.id));
                    if (affiliate && existing[0] && existing[0].status !== "cancelled") {
                      if (existing[0].status === "valid") {
                        await updateAffiliateBalance(affiliate.id, -existing[0].amount, tx);
                      }
                      await tx.update(affiliateCommissions)
                        .set({ status: "cancelled", updatedAt: new Date() })
                        .where(eq(affiliateCommissions.id, existing[0].id));
                    }
                  }

                  await tx.update(orders).set({ benefitsReverted: 1 }).where(eq(orders.id, order.id));
                }
              }).catch(err => console.error("Erro no processamento de benefícios/afiliado:", err));
              tasks.push(benefitsAndAffiliateTask);

              if (input.status === "completed" && order.affiliateCode) {
                tasks.push((async () => {
                  await benefitsAndAffiliateTask;
                  const completedAffiliate = await getUserByAffiliateCode(order.affiliateCode as string);
                  if (!completedAffiliate || completedAffiliate.id === order.userId) return;
                  const completedCommission = Math.floor(Math.max(order.totalAmount, 0) * 0.10);
                  const { notifyAffiliateOfOrder } = await import("./_core/affiliateNotifications");
                  await notifyAffiliateOfOrder(completedAffiliate, order as any, "completed", completedCommission);
                })().catch(err => console.error("Erro Notificar Afiliado após conclusão:", err)));
              }

              await Promise.all(tasks);
			            } catch (asyncError) {
			              console.error("Erro no processamento assíncrono de status:", asyncError);
			            }
			          })();
          
          return { success: true };
        }),

      delete: adminProcedure
        .input(z.number())
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { deleteOrder } = await import("./db");
          await deleteOrder(input);
          return { success: true };
        }),

      deleteAll: adminProcedure
        .mutation(async ({ ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { orders, orderItems } = await import("../drizzle/schema");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          // Apaga todos os itens de pedidos primeiro (integridade referencial)
          await db.delete(orderItems);
          // Depois apaga todos os pedidos
          await db.delete(orders);
          return { success: true };
        }),

      generateInvoice: adminProcedure
        .input(z.object({
          orderNumber: z.string(),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getOrderByNumberWithItems, getSetting } = await import("./db");
          const order = await getOrderByNumberWithItems(input.orderNumber);
          
          if (!order) throw new Error("Pedido não encontrado");

          const customLogo = await getSetting("invoice_logo");
          const trackingToken = await createOrderTrackingToken(order.id, order.orderNumber);

          return {
            order: { ...order, trackingToken },
            company: {
              ...COMPANY_INFO,
              logo: customLogo || COMPANY_INFO.logo,
            },
          };
        }),

      sendInvoiceEmail: adminProcedure
        .input(z.object({
          orderNumber: z.string(),
          customerEmail: z.string().email(),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getOrderByNumberWithItems, getSetting } = await import("./db");
          const { sendEmail } = await import("./_core/email");
          const { generateInvoiceEmailHTML, generateEmailText } = await import("./_core/emailTemplates");
          
          const order = await getOrderByNumberWithItems(input.orderNumber);
          if (!order) throw new Error("Pedido não encontrado");

          const customLogo = await getSetting("invoice_logo");
          const invoiceData = {
            customerName: order.customerName,
            customerEmail: order.customerEmail,
            customerPhone: order.customerPhone,
            orderNumber: order.orderNumber,
            status: order.status,
            totalAmount: order.totalAmount,
            paymentMethod: order.paymentMethod,
            paymentReference: order.paymentReference,
            issuedAt: order.createdAt,
            items: order.items.map((item: any) => ({
              productName: item.productName,
              productPrice: item.productPrice,
              quantity: item.quantity,
              gameName: item.gameName,
              playerId: item.playerId,
              playerNickname: item.playerNickname,
              productImage: item.productImage,
              productSubtype: item.productSubtype,
              categoryType: item.categoryType,
            })),
            company: {
              ...COMPANY_INFO,
              logo: customLogo || COMPANY_INFO.logo,
            },
          };

          const html = generateInvoiceEmailHTML(invoiceData);
          const text = generateEmailText(invoiceData);

          const success = await sendEmail({
            to: input.customerEmail,
            subject: `Fatura do seu Pedido - ${order.orderNumber} | MD Recargas`,
            text,
            html,
            fromType: 'noreply',
          });

          if (!success) throw new Error("Falha ao enviar e-mail");
          return { success: true };
        }),

    uploadProof: adminProcedure
      .input(z.object({
        fileData: z.string().min(1).max(MAX_PROOF_BASE64_LENGTH),
        fileName: z.string().min(1).max(255),
        mimeType: z.enum(PROOF_MIME_TYPES),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { storagePut } = await import("./storage");
        const buffer = decodeProofUpload(input.fileData, input.mimeType);
        const fileKey = `proofs/${randomUUID()}-${sanitizeUploadFilename(input.fileName)}`;
        
        const { url } = await storagePut(fileKey, buffer, input.mimeType);
        return { url, fileKey };
      }),
    }),
    
    // Banners management
    banners: router({
      list: adminProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { banners } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) return [];
        return db.select().from(banners);
      }),
      
      create: adminProcedure
        .input(z.object({
          title: z.string(),
          imageUrl: z.string(),
          linkUrl: z.string().optional(),
          description: z.string().optional(),
          order: z.number().default(0),
          isActive: z.number().default(1),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { banners } = await import("../drizzle/schema");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.insert(banners).values(input);
        }),
      
      update: adminProcedure
        .input(z.object({
          id: z.number(),
          data: z.object({
            title: z.string().optional(),
            imageUrl: z.string().optional(),
            linkUrl: z.string().optional(),
            description: z.string().optional(),
            order: z.number().optional(),
            isActive: z.number().optional(),
          }),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { banners } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.update(banners).set(input.data).where(eq(banners.id, input.id));
        }),
      
      delete: adminProcedure
        .input(z.number())
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { banners } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.delete(banners).where(eq(banners.id, input));
        }),
    }),
    
    // Popups management
    popups: router({
      list: adminProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { popups } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) return [];
        return db.select().from(popups);
      }),
      
      create: adminProcedure
        .input(z.object({
          title: z.string(),
          description: z.string().optional(),
          imageUrl: z.string(),
          linkUrl: z.string().optional(),
          isActive: z.number().default(1),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { popups } = await import("../drizzle/schema");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.insert(popups).values(input);
        }),
      
      update: adminProcedure
        .input(z.object({
          id: z.number(),
          data: z.object({
            title: z.string().optional(),
            description: z.string().optional(),
            imageUrl: z.string().optional(),
            linkUrl: z.string().optional(),
            isActive: z.number().optional(),
          }),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { popups } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.update(popups).set(input.data).where(eq(popups.id, input.id));
        }),
      
      delete: adminProcedure
        .input(z.number())
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { popups } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.delete(popups).where(eq(popups.id, input));
        }),
    }),
  }),

  chat: router({
    sendMessage: publicProcedure
      .input(z.object({
        message: z.string(),
        history: z.array(z.object({
          role: z.enum(["user", "assistant"]),
          content: z.string(),
        })).optional(),
      }))
      .mutation(async ({ input }) => {
        console.log("[CHAT] Recebida mensagem do cliente:", input.message.substring(0, 100));
        const { getAssistantFallbackReply } = await import("./_core/assistantFallback");
        const { ASSISTANT_SYSTEM_PROMPT } = await import("./_core/assistantPrompt");
        const { isLLMConfigured } = await import("./_core/llm");

        // Perguntas práticas devem sempre consultar a fonte determinística primeiro.
        // Assim, produto, preço, variante, pagamento, pedido e política não dependem
        // de uma resposta generativa e permanecem coerentes com o estado atual do site.
        const fallback = await getAssistantFallbackReply(input.message);

        // Saudações não são consultas comerciais. Respondemos de forma instantânea e natural,
        // sem carregar catálogo nem depender de uma chamada de IA externa.
        if (fallback.source === "greeting") {
          return { reply: fallback.reply, needsWhatsApp: false, source: fallback.source, aiAvailable: isLLMConfigured() };
        }

        // Sem chave configurada, o fallback determinístico continua atendendo com dados reais.
        // Com Gemini disponível, o modelo recebe o contexto atual e usa ferramentas para responder de forma natural e específica.
        if (!isLLMConfigured()) {
          return { reply: fallback.reply, needsWhatsApp: false, source: fallback.source, aiAvailable: false };
        }

        const { invokeLLM } = await import("./_core/llm");
        type Tool = any;
        const { getActiveProducts, getActiveBanners, getDb } = await import("./db");
        console.log("[CHAT] Carregando ferramentas de busca...");

        // 1. Ferramenta para buscar metadados do site
        const searchSiteMetadata: Tool = {
          type: "function",
          function: {
            name: "search_site_metadata",
            description: "Busca informações completas sobre produtos disponíveis, preços, categorias, banners promocionais, políticas do site, métodos de pagamento, programa de afiliados e sistema de pontos. SEMPRE use esta ferramenta antes de responder perguntas sobre o site, produtos, preços ou serviços.",
            parameters: {
              type: "object",
              properties: {
                query: {
                  type: "string",
                  description: "A consulta de busca do usuário"
                }
              },
              required: ["query"]
            }
          }
        };

        // 2. Ferramenta para buscar posts do blog
        const searchBlogPosts: Tool = {
          type: "function",
          function: {
            name: "search_blog_posts",
            description: "Busca posts e artigos publicados no blog do site. Use quando o cliente perguntar sobre conteúdo, notícias, tutoriais, artigos ou novidades.",
            parameters: {
              type: "object",
              properties: {
                query: {
                  type: "string",
                  description: "A consulta de busca sobre posts do blog"
                }
              },
              required: ["query"]
            }
          }
        };

        // 3. Ferramenta para buscar pedidos
        const searchOrder: Tool = {
          type: "function",
          function: {
            name: "search_order",
            description: "Busca informações sobre um pedido específico pelo número. Use quando o cliente perguntar sobre o estado de um pedido ou quiser acompanhar uma compra.",
            parameters: {
              type: "object",
              properties: {
                orderNumber: {
                  type: "string",
                  description: "O número do pedido (ex: MD-12345)"
                },
                customerPhone: {
                  type: "string",
                  description: "O mesmo telefone usado na compra, necessário para validar o acesso ao estado"
                }
              },
              required: ["orderNumber", "customerPhone"]
            }
          }
        };

        // 4. Implementação das funções de ferramentas
        const availableTools: Record<string, (args: any) => Promise<string>> = {
          search_site_metadata: async ({ query }: { query: string }) => {
            const products = await getActiveProducts();
            const banners = await getActiveBanners();
            
            let result = "=== INFORMAÇÕES COMPLETAS DO SITE MD RECARGAS ===\n\n";
            
            // Todos os produtos com detalhes
            result += "📦 CATÁLOGO DE PRODUTOS:\n";
            const queryLower = query.toLowerCase();
            const filteredProducts = products.filter((p: any) => 
              p.name.toLowerCase().includes(queryLower) || 
              p.categoryName?.toLowerCase().includes(queryLower) ||
              p.description?.toLowerCase().includes(queryLower)
            );
            const productsToShow = filteredProducts.length > 0 ? filteredProducts : products;
            productsToShow.slice(0, 15).forEach((p: any) => {
              result += `- ${p.name} | Preço: ${(p.price / 100).toFixed(2)} Kz`;
              if (p.originalPrice && p.originalPrice > p.price) result += ` (antes: ${(p.originalPrice / 100).toFixed(2)} Kz)`;
              result += ` | Categoria: ${p.categoryName || "Sem categoria"}`;
              if (p.bonus) result += ` | Bónus: ${p.bonus}`;
              if (p.shortDescription) result += ` | ${p.shortDescription}`;
              if (p.slug) result += ` | Link: https://recargas.morasio.online/produto/${p.slug}`;
              result += `\n`;
            });
            if (productsToShow.length > 15) result += `...e mais ${productsToShow.length - 15} produtos disponíveis.\n`;
            result += `\nTotal de produtos ativos: ${products.length}\n`;
            
            // Categorias disponíveis
            const categorias = [...new Set(products.map((p: any) => p.categoryName))];
            result += `\n📂 CATEGORIAS: ${categorias.join(", ")}\n`;
            
            result += "\n🎯 PROMOÇÕES E BANNERS:\n";
            if (banners.length > 0) {
              banners.forEach((b: any) => {
                const bannerLink = b.linkUrl
                  ? (b.linkUrl.startsWith("http") ? b.linkUrl : `https://recargas.morasio.online${b.linkUrl}`)
                  : "";
                result += `- ${b.title}${b.description ? ': ' + b.description : ''}${bannerLink ? ` | Link: ${bannerLink}` : ""}\n`;
              });
            } else {
              result += "Nenhuma promoção ativa no momento.\n";
            }
            
            result += "\n💳 MÉTODOS DE PAGAMENTO:\n";
            result += "- Express: 973 929 712\n";
            result += "- PayPay AO: 930 441 438\n";
            result += "- Unitel Money: 973 929 712\n";
            result += "- IBAN Banco BAI: 0040.0000.9841.5347.1016.4 (Delvis de Jesus Manuel de Morais)\n";
            result += "- IBAN Banco BFA: 0006.0000.6124.2719.3019.8 (Delvis de Jesus Manuel de Morais)\n";
            result += "- Pagamento Presencial: combinar local com a equipa\n";
            
            result += "\n📋 POLÍTICAS:\n";
            result += "- Devolução: Não aceitamos devoluções para produtos digitais (recargas de jogos). Para produtos físicos, contacte em até 7 dias.\n";
            result += "- Entrega Digital: Recargas são processadas em até 1 hora após confirmação do pagamento.\n";
            result += "- Entrega Física: 2-5 dias úteis para produtos físicos.\n";
            result += "- Comprovativo: Após pagar, envie o comprovativo no checkout para confirmação.\n";
            
            result += "\n⭐ SISTEMA DE PONTOS:\n";
            result += "- Ganhe 1 ponto a cada 1.000 Kz gastos\n";
            result += "- Use pontos como desconto em compras futuras\n";
            result += "- Pontos são acumulados automaticamente após cada compra confirmada\n";
            
            result += "\n🤝 PROGRAMA DE AFILIADOS:\n";
            result += "- Qualquer usuário registrado pode se tornar afiliado\n";
            result += "- Acesse o painel de afiliado no seu perfil após fazer login\n";
            result += "- Compartilhe seu código de afiliado e ganhe comissão por cada venda\n";
            result += "- Comissões podem ser sacadas via métodos de pagamento disponíveis\n";
            
            result += "\n🔗 LINKS ÚTEIS:\n";
            result += "- Site: https://recargas.morasio.online\n";
            result += "- Acompanhar Pedido: https://recargas.morasio.online/acompanhar-pedido\n";
            result += "- Blog: https://recargas.morasio.online/blog\n";
            result += "- Baixar Fatura: https://recargas.morasio.online/baixar-fatura\n";
            result += "- WhatsApp: +244 973 929 712\n";
            result += "- E-mail: recargas@morasio.online\n";
            
            result += "\n🏢 SOBRE A EMPRESA:\n";
            result += "- Nome: MD Recargas (Morásio Digital)\n";
            result += "- NIF: 5002678500\n";
            result += "- Localização: Luanda, Angola\n";
            result += "- Especialidade: Recargas de jogos (Free Fire, PUBG, Mobile Legends, etc), produtos digitais e físicos\n";
            
            return result;
          },
          
          search_blog_posts: async ({ query }: { query: string }) => {
            const db = await getDb();
            if (!db) return "Não foi possível acessar o banco de dados.";
            
            const { blogPosts } = await import("../drizzle/schema");
            const { desc, eq } = await import("drizzle-orm");
            
            const posts = await db.select().from(blogPosts)
              .where(eq(blogPosts.isPublished, 1))
              .orderBy(desc(blogPosts.createdAt))
              .limit(20);
            const normalizedQuery = query.toLocaleLowerCase("pt-AO").trim();
            const relevantPosts = normalizedQuery
              ? posts.filter((post: any) => `${post.title} ${post.excerpt || ""} ${post.content || ""} ${post.category || ""}`.toLocaleLowerCase("pt-AO").includes(normalizedQuery))
              : posts;
            const postsToShow = relevantPosts.length ? relevantPosts : posts.slice(0, 6);
            
            let result = "=== POSTS DO BLOG ===\n\n";
            
            if (postsToShow.length > 0) {
              postsToShow.slice(0, 8).forEach((post: any) => {
                result += `📝 ${post.title}\n`;
                if (post.excerpt) result += `   Resumo: ${post.excerpt}\n`;
                if (post.category) result += `   Categoria: ${post.category}\n`;
                result += `   Autor: ${post.author || 'Morásio Digital'}\n`;
                result += `   Link: https://recargas.morasio.online/blog/post/${post.slug}\n\n`;
              });
            } else {
              result += "Nenhum post publicado encontrado.\n";
            }
            
            return result;
          },

          search_order: async ({ orderNumber, customerPhone }: { orderNumber: string; customerPhone: string }) => {
            const { getOrderByNumberWithItems } = await import("./db");
            const order = await getOrderByNumberWithItems(orderNumber.trim());
            if (!order) return `Pedido "${orderNumber}" não encontrado. Verifique o número e tente novamente.`;
            const normalizePhone = (value: string) => value.replace(/\D/g, "");
            if (normalizePhone(order.customerPhone) !== normalizePhone(customerPhone)) {
              return "Não foi possível confirmar o telefone deste pedido. Para proteger a compra, use a página https://recargas.morasio.online/acompanhar-pedido com os dados usados no checkout.";
            }
            
            const statusMap: Record<string, string> = {
              completed: "✅ Concluído",
              pending: "⏳ Pendente",
              processing: "🔄 Processando",
              paid: "💰 Pago",
              cancelled: "❌ Cancelado",
              refunded: "↩️ Reembolsado"
            };
            
            let result = `=== PEDIDO ${order.orderNumber} ===\n`;
            result += `Estado: ${statusMap[order.status] || order.status}\n`;
            result += `Data do pedido: ${new Date(order.createdAt).toLocaleDateString("pt-AO")}\n`;
            result += `Por segurança, detalhes pessoais e comprovativos devem ser consultados na página de acompanhamento.\n`;
            if (order.items && order.items.length > 0) {
              result += `\nItens:\n`;
              order.items.forEach((item: any) => {
                result += `- ${item.productName} (${item.gameName}) x${item.quantity} = ${((item.productPrice * item.quantity) / 100).toFixed(2)} Kz\n`;
              });
            }
            result += `\nLink para acompanhar: https://recargas.morasio.online/pedido/${order.orderNumber}\n`;
            return result;
          }
        };

        // Construir mensagens com histórico
        let messages: any[] = [
          {
            role: "system" as const,
            content: `${ASSISTANT_SYSTEM_PROMPT}\n\nCONTEXTO FACTUAL JÁ CONSULTADO PARA ESTA MENSAGEM:\n${fallback.reply}\n\nUse este contexto como base inicial. Se a pergunta exigir mais detalhes, chame a ferramenta apropriada antes de responder.`,
          },
        ];

        // Adicionar histórico da conversa se disponível
        if (input.history && input.history.length > 0) {
          for (const msg of input.history.slice(-6)) {
            messages.push({
              role: msg.role as "user" | "assistant",
              content: msg.content,
            });
          }
        }

        // Adicionar a mensagem atual
        messages.push({
          role: "user" as const,
          content: input.message,
        });

        console.log("[CHAT] Invocando LLM com", messages.length, "mensagens e 3 ferramentas");
        let response = await invokeLLM({
          messages: messages,
          tools: [searchSiteMetadata, searchBlogPosts, searchOrder],
          toolChoice: "auto",
        });
        console.log("[CHAT] Resposta do LLM recebida. Tool calls:", response.choices?.[0]?.message?.tool_calls?.length || 0);

        // Loop para lidar com chamadas de função (máximo 3 iterações para evitar loops infinitos)
        let iterations = 0;
        while (response.choices?.[0]?.message?.tool_calls && iterations < 3) {
          iterations++;
          const toolCalls = response.choices[0].message.tool_calls;
          
          messages.push({
            role: "assistant" as const,
            content: response.choices[0].message.content || "",
            tool_calls: toolCalls,
          });

          for (const call of toolCalls) {
            const toolFunction = availableTools[call.function.name];
            if (toolFunction) {
              try {
                const args = JSON.parse(call.function.arguments);
                const toolResult = await toolFunction(args);
                messages.push({
                  role: "tool" as const,
                  content: toolResult,
                  name: call.function.name,
                  tool_call_id: call.id,
                });
              } catch (e) {
                messages.push({
                  role: "tool" as const,
                  content: "Erro ao executar a ferramenta. Responda com base no que você já sabe.",
                  name: call.function.name,
                  tool_call_id: call.id,
                });
              }
            }
          }

          response = await invokeLLM({
            messages: messages,
            tools: [searchSiteMetadata, searchBlogPosts, searchOrder],
            toolChoice: "auto",
          });
        }

        const content = response.choices?.[0]?.message?.content;
        const generationFailed = response.choices?.[0]?.finish_reason === "error";
        if (generationFailed || typeof content !== "string" || !content.trim()) {
          return { reply: fallback.reply, needsWhatsApp: false, source: fallback.source, aiAvailable: false };
        }

        const reply = content;
        console.log("[CHAT] Resposta final enviada ao cliente. Comprimento:", reply.length);
        return { reply, needsWhatsApp: false, source: "ai", aiAvailable: true };
      }),
  }),
  support: router({
    sendMessage: publicProcedure
      .input(z.object({
        name: z.string(),
        email: z.string().email(),
        phone: z.string().optional(),
        subject: z.string().optional(),
        message: z.string(),
      }))
      .mutation(async ({ input }) => {
        const { notifyOwner } = await import("./_core/notification");
        
        try {
          await notifyOwner({
            title: `Nova mensagem de suporte de ${input.name}`,
            content: `Email: ${input.email}\nTelefone: ${input.phone || "Não informado"}\nAssunto: ${input.subject || "Sem assunto"}\n\nMensagem:\n${input.message}`,
          });

          return { success: true };
        } catch (error) {
          console.error("Support message error:", error);
          return { success: false };
        }
      }),
   }),

  newsletter: router({
    subscribe: publicProcedure
      .input(z.object({
        email: z.string().trim().email().max(320),
        name: z.string().trim().max(100).optional(),
      }))
      .mutation(async ({ input }) => {
        const { subscribeToNewsletter } = await import("./db");
        const result = await subscribeToNewsletter(input.email, input.name);
        let welcomeEmailSent = false;

        if (result.created || result.reactivated) {
          const { sendEmailDetailed } = await import("./_core/email");
          const { generateNewsletterWelcomeHTML, generateNewsletterWelcomeText } = await import("./_core/emailTemplates");
          const mailResult = await sendEmailDetailed({
            to: result.email,
            subject: "Inscrição confirmada na MD Recargas",
            text: generateNewsletterWelcomeText(input.name),
            html: generateNewsletterWelcomeHTML(input.name),
            fromType: "noreply",
          });
          welcomeEmailSent = mailResult.success;
          if (!mailResult.success) {
            console.warn(`[Newsletter] Subscrição gravada, mas o e-mail de boas-vindas não foi enviado para ${result.email}: ${mailResult.error || "erro desconhecido"}`);
          }
        }

        return {
          success: true,
          ...result,
          welcomeEmailSent,
        };
      }),
  }),

  // Social Links management
  socialLinks: router({
    getAll: publicProcedure.query(async () => {
      const { getDb } = await import("./db");
      const { socialLinks } = await import("../drizzle/schema");
      const { asc } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return [];
      return db.select().from(socialLinks).orderBy(asc(socialLinks.order));
    }),

    create: adminProcedure
      .input(z.object({
        platform: z.string(),
        url: z.string().url(),
        order: z.number().default(0),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { socialLinks } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        
        try {
          // Usando onDuplicateKeyUpdate para agir como um Upsert baseado na plataforma (que é UNIQUE)
          return await db.insert(socialLinks)
            .values({
              platform: input.platform.toLowerCase(),
              url: input.url,
              order: input.order,
            })
            .onDuplicateKeyUpdate({
              set: {
                url: input.url,
                order: input.order,
              }
            });
        } catch (error: any) {
          console.error("[SocialLinks] Upsert error:", error);
          throw new Error("Erro ao salvar rede social no banco de dados. Verifique se a tabela existe.");
        }
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        platform: z.string().optional(),
        url: z.string().url().optional(),
        order: z.number().optional(),
        isActive: z.number().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { socialLinks } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        const { id, ...data } = input;
    try {
      return await db.update(socialLinks).set(data).where(eq(socialLinks.id, id));
    } catch (error: any) {
      console.error("[SocialLinks] Update error:", error);
      throw new Error(error.message || "Erro ao atualizar rede social");
    }
  }),

    delete: adminProcedure
      .input(z.number())
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { socialLinks } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        return db.delete(socialLinks).where(eq(socialLinks.id, input));
      }),
  }),

  // Public banners and popups
  banners: router({
    list: publicProcedure.query(async () => {
      const { getDb } = await import("./db");
      const { banners } = await import("../drizzle/schema");
      const { eq } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return [];
      return db.select().from(banners).where(eq(banners.isActive, 1));
    }),
  }),

  popups: router({
    list: publicProcedure.query(async () => {
      const { getDb } = await import("./db");
      const { popups } = await import("../drizzle/schema");
      const { eq } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return [];
      return db.select().from(popups).where(eq(popups.isActive, 1));
    }),
  }),

  blog: router({
    list: publicProcedure.query(async () => {
      const { getDb } = await import("./db");
      const { blogPosts } = await import("../drizzle/schema");
      const db = await getDb();
      if (!db) return [];
      const { desc } = await import("drizzle-orm");
      return db.select().from(blogPosts).orderBy(desc(blogPosts.createdAt));
    }),

    byAuthor: publicProcedure
      .input(z.string().trim().min(1).max(180))
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { blogPosts, users } = await import("../drizzle/schema");
        const { and, desc, eq, like, or } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return { authorName: input, avatarUrl: null, posts: [] };
        let posts = await db.select().from(blogPosts).where(and(eq(blogPosts.isPublished, 1), like(blogPosts.author, `${input}%`))).orderBy(desc(blogPosts.createdAt));
        const matchedUser = await db.select().from(users).where(or(eq(users.creatorName, input), eq(users.name, input))).limit(1);
        if (matchedUser[0]) {
          const linkedPosts = await db.select().from(blogPosts).where(and(eq(blogPosts.isPublished, 1), eq(blogPosts.authorUserId, matchedUser[0].id))).orderBy(desc(blogPosts.createdAt));
          if (linkedPosts.length) posts = linkedPosts;
        }
        const linkedUser = posts[0]?.authorUserId ? (await db.select().from(users).where(eq(users.id, posts[0].authorUserId)).limit(1))[0] : matchedUser[0];
        const avatarUrl = linkedUser?.creatorAvatarUrl || linkedUser?.avatarUrl || posts[0]?.authorAvatarUrl || null;
        return { authorName: linkedUser?.creatorName || posts[0]?.author || input, avatarUrl, posts: posts.map((post) => ({ ...post, authorAvatarUrl: avatarUrl || post.authorAvatarUrl })) };
      }),

    create: protectedProcedure
      .input(z.object({
        title: z.string(),
        content: z.string(),
        excerpt: z.string().optional(),
        imageUrl: z.string().optional(),
        videoUrl: z.string().optional(),
        category: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { getDb } = await import("./db");
        const { blogPosts } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        
        const slug = input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        await db.insert(blogPosts).values({
          title: input.title,
          slug,
          content: input.content,
          excerpt: input.excerpt,
          imageUrl: input.imageUrl,
          videoUrl: input.videoUrl,
          category: input.category,
          author: "Morásio Digital",
          isPublished: 1,
          viewCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        return { success: true };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        title: z.string(),
        content: z.string(),
        excerpt: z.string().optional(),
        imageUrl: z.string().optional(),
        videoUrl: z.string().optional(),
        category: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogPosts } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        const previous = await db.select().from(blogPosts).where(eq(blogPosts.id, input.id)).limit(1);
        if (!previous[0]) throw new Error("Post não encontrado");
        const slug = input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        await db.update(blogPosts).set({
          title: input.title,
          slug,
          content: input.content,
          excerpt: input.excerpt,
          imageUrl: input.imageUrl,
          videoUrl: input.videoUrl,
          category: input.category,
          updatedAt: new Date(),
        }).where(eq(blogPosts.id, input.id));
        void import("./_core/blogNotifications").then(({ notifyBlogUpdate }) => notifyBlogUpdate({ title: input.title, author: previous[0].author, authorEmail: previous[0].authorEmail, slug }).catch((error) => console.error("[Blog] Falha ao notificar atualização:", error)));
        return { success: true };
      }),

    getBySlug: publicProcedure
      .input(z.string())
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { blogPosts } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return null;
        
        const result = await db.select().from(blogPosts).where(eq(blogPosts.slug, input)).limit(1);
        return result.length > 0 ? result[0] : null;
      }),

    submitPost: publicProcedure
      .input(z.object({
        title: z.string().trim().min(3).max(300),
        excerpt: z.string().max(1000).optional(),
        content: z.string().trim().min(20),
        imageUrl: z.string().optional(),
        authorAvatarUrl: z.string().url().optional(),
        category: z.string().optional(),
        gameNickname: z.string().optional(),
        gameId: z.string().optional(),
        authorName: z.string().trim().max(120).optional(),
        authorEmail: z.string().email().optional(),
        authorNick: z.string().trim().max(100).optional(),
        videoUrl: z.string().url().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { getDb } = await import("./db");
        const { blogPosts } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        const creatorName = ctx.user?.creatorName || ctx.user?.name || input.authorName;
        const creatorEmail = ctx.user?.email || input.authorEmail;
        if (!creatorName || !creatorEmail) throw new Error("Nome e e-mail do criador são obrigatórios para visitantes.");
        const creatorAvatar = ctx.user ? (ctx.user.creatorAvatarUrl || ctx.user.avatarUrl || null) : (input.authorAvatarUrl || null);
        const slug = input.title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const authorDisplay = input.authorNick ? `${creatorName} (${input.authorNick})` : creatorName;
        await db.insert(blogPosts).values({
          title: input.title,
          slug,
          content: input.content,
          excerpt: input.excerpt,
          imageUrl: input.imageUrl,
          videoUrl: input.videoUrl,
          authorAvatarUrl: creatorAvatar,
          authorUserId: ctx.user?.id,
          authorEmail: creatorEmail,
          category: input.category,
          author: authorDisplay,
          isPublished: 0,
          viewCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        void import("./_core/blogNotifications").then(({ notifyBlogSubmission }) => notifyBlogSubmission({ title: input.title, author: authorDisplay, authorEmail: creatorEmail, slug }).catch((error) => console.error("[Blog] Falha ao notificar novo post:", error)));
        return { success: true, message: "Post enviado para revisão!" };
      }),

    delete: adminProcedure
      .input(z.number())
      .mutation(async ({ input, ctx }) => {
        const { getDb } = await import("./db");
        const { blogPosts } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        
        await db.delete(blogPosts).where(eq(blogPosts.id, input));
        return { success: true };
      }),

    approvePost: adminProcedure
      .input(z.number())
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogPosts } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        const post = await db.select().from(blogPosts).where(eq(blogPosts.id, input)).limit(1);
        if (!post[0]) throw new Error("Post não encontrado");
        await db.update(blogPosts).set({ isPublished: 1, updatedAt: new Date() }).where(eq(blogPosts.id, input));
        void import("./_core/blogNotifications").then(({ notifyBlogApproval }) => notifyBlogApproval({ title: post[0].title, author: post[0].author, authorEmail: post[0].authorEmail, slug: post[0].slug, approved: true }).catch((error) => console.error("[Blog] Falha ao notificar aprovação:", error)));
        return { success: true };
      }),

    rejectPost: adminProcedure
      .input(z.object({ id: z.number(), reason: z.string().max(500).optional() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogPosts } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        const post = await db.select().from(blogPosts).where(eq(blogPosts.id, input.id)).limit(1);
        if (!post[0]) throw new Error("Post não encontrado");
        await db.update(blogPosts).set({ isPublished: 0, updatedAt: new Date() }).where(eq(blogPosts.id, input.id));
        void import("./_core/blogNotifications").then(({ notifyBlogApproval }) => notifyBlogApproval({ title: post[0].title, author: post[0].author, authorEmail: post[0].authorEmail, slug: post[0].slug, approved: false, reason: input.reason }).catch((error) => console.error("[Blog] Falha ao notificar rejeição:", error)));
        return { success: true };
      }),

    toggleVisibility: adminProcedure
      .input(z.object({
        id: z.number(),
        isPublished: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogPosts } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        
        await db.update(blogPosts).set({
          isPublished: input.isPublished,
          updatedAt: new Date(),
        }).where(eq(blogPosts.id, input.id));
        return { success: true };
      }),

    search: publicProcedure
      .input(z.object({
        query: z.string(),
        category: z.string().optional(),
        author: z.string().optional(),
      }))
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { blogPosts } = await import("../drizzle/schema");
        const { eq, like, and, or, desc } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        
        const searchTerm = `%${input.query}%`;
        const conditions = [
          eq(blogPosts.isPublished, 1),
          or(
            like(blogPosts.title, searchTerm),
            like(blogPosts.content, searchTerm),
            like(blogPosts.author, searchTerm)
          )
        ];
        
        if (input.category) {
          conditions.push(eq(blogPosts.category, input.category));
        }
        
        if (input.author) {
          conditions.push(like(blogPosts.author, `%${input.author}%`));
        }
        
        return db.select().from(blogPosts).where(and(...conditions)).orderBy(desc(blogPosts.createdAt));
      }),

    trending: publicProcedure
      .input(z.object({
        period: z.enum(["week", "month", "all"]).default("month"),
      }))
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { blogPosts } = await import("../drizzle/schema");
        const { eq, gte, desc, and } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        
        const now = new Date();
        let startDate = new Date();
        
        if (input.period === "week") {
          startDate.setDate(now.getDate() - 7);
        } else if (input.period === "month") {
          startDate.setMonth(now.getMonth() - 1);
        } else {
          startDate = new Date(0);
        }
        
        return db.select().from(blogPosts)
          .where(
            and(
              eq(blogPosts.isPublished, 1),
              gte(blogPosts.createdAt, startDate)
            )
          )
          .orderBy(desc(blogPosts.viewCount));
      }),

    incrementViews: publicProcedure
      .input(z.number())
      .mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { blogPosts } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return { success: false };
        
        const post = await db.select().from(blogPosts).where(eq(blogPosts.id, input)).limit(1);
        if (post.length === 0) return { success: false };
        
        await db.update(blogPosts)
          .set({ viewCount: post[0].viewCount + 1 })
          .where(eq(blogPosts.id, input));
        
        return { success: true };
      }),

    incrementLikes: publicProcedure
      .input(z.number())
      .mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { blogPosts } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return { success: false };
        
        const post = await db.select().from(blogPosts).where(eq(blogPosts.id, input)).limit(1);
        if (post.length === 0) return { success: false };
        
        await db.update(blogPosts)
          .set({ likeCount: post[0].likeCount + 1 })
          .where(eq(blogPosts.id, input));
        
        return { success: true };
      }),

    setViews: adminProcedure
      .input(z.object({
        id: z.number(),
        viewCount: z.number().min(0),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogPosts } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        
        await db.update(blogPosts).set({ viewCount: input.viewCount }).where(eq(blogPosts.id, input.id));
        return { success: true };
      }),

    setLikes: adminProcedure
      .input(z.object({
        id: z.number(),
        likeCount: z.number().min(0),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogPosts } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        
        await db.update(blogPosts).set({ likeCount: input.likeCount }).where(eq(blogPosts.id, input.id));
        return { success: true };
      }),

    createComment: publicProcedure
      .input(z.object({
        postId: z.number(),
        authorName: z.string(),
        authorEmail: z.string().email(),
        content: z.string(),
      }))
      .mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { blogComments, blogPosts } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        const post = await db.select().from(blogPosts).where(eq(blogPosts.id, input.postId)).limit(1);
        if (!post[0]) throw new Error("Post não encontrado");

        await db.insert(blogComments).values({
          postId: input.postId,
          authorName: input.authorName,
          authorEmail: input.authorEmail,
          content: input.content,
          isApproved: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        void import("./_core/blogNotifications").then(({ notifyBlogComment }) => notifyBlogComment({ title: post[0].title, author: post[0].author, authorEmail: post[0].authorEmail, commenterName: input.authorName, comment: input.content, postId: input.postId, slug: post[0].slug }).catch((error) => console.error("[Blog] Falha ao notificar comentário:", error)));

        return { success: true };
      }),

    listComments: publicProcedure
      .input(z.number())
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { blogComments } = await import("../drizzle/schema");
        const { eq, and, desc } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];

        const comments = await db.select()
          .from(blogComments)
          .where(and(eq(blogComments.postId, input), eq(blogComments.isApproved, 1)))
          .orderBy(desc(blogComments.createdAt));
        // Attach replies to each comment
        const { blogCommentReplies } = await import("../drizzle/schema");
        const commentsWithReplies = await Promise.all(
          comments.map(async (comment) => {
            const replies = await db.select()
              .from(blogCommentReplies)
              .where(and(eq(blogCommentReplies.commentId, comment.id), eq(blogCommentReplies.isApproved, 1)))
              .orderBy(desc(blogCommentReplies.createdAt));
            return { ...comment, replies };
          })
        );
        return commentsWithReplies;
      }),

    getCommentsByStatus: adminProcedure
      .input(z.object({ postId: z.number().optional(), status: z.enum(["pending", "approved", "all"]).default("pending") }))
      .query(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogComments } = await import("../drizzle/schema");
        const { and, desc, eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        const conditions = [];
        if (input.postId !== undefined) conditions.push(eq(blogComments.postId, input.postId));
        if (input.status === "pending") conditions.push(eq(blogComments.isApproved, 0));
        if (input.status === "approved") conditions.push(eq(blogComments.isApproved, 1));
        return db.select().from(blogComments).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(blogComments.createdAt));
      }),

    approveComment: adminProcedure
      .input(z.number())
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogComments } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        await db.update(blogComments).set({ isApproved: 1, updatedAt: new Date() }).where(eq(blogComments.id, input));
        return { success: true };
      }),

    deleteComment: adminProcedure
      .input(z.number())
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogComments } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        await db.delete(blogComments).where(eq(blogComments.id, input));
        return { success: true };
      }),

    approveCommentsBatch: adminProcedure
      .input(z.object({ ids: z.array(z.number()).min(1).max(200) }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogComments } = await import("../drizzle/schema");
        const { inArray } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        await db.update(blogComments).set({ isApproved: 1, updatedAt: new Date() }).where(inArray(blogComments.id, input.ids));
        return { success: true, count: input.ids.length };
      }),

    deleteCommentsBatch: adminProcedure
      .input(z.object({ ids: z.array(z.number()).min(1).max(200) }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogComments } = await import("../drizzle/schema");
        const { inArray } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        await db.delete(blogComments).where(inArray(blogComments.id, input.ids));
        return { success: true, count: input.ids.length };
      }),

    createReply: publicProcedure
      .input(z.object({
        commentId: z.number(),
        authorName: z.string(),
        authorEmail: z.string().email(),
        content: z.string(),
      }))
      .mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { blogComments, blogCommentReplies, blogPosts } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        const comment = await db.select().from(blogComments).where(eq(blogComments.id, input.commentId)).limit(1);
        if (!comment[0]) throw new Error("Comentário não encontrado");
        const post = await db.select().from(blogPosts).where(eq(blogPosts.id, comment[0].postId)).limit(1);
        if (!post[0]) throw new Error("Post não encontrado");
        await db.insert(blogCommentReplies).values({
          commentId: input.commentId,
          authorName: input.authorName,
          authorEmail: input.authorEmail,
          content: input.content,
          isApproved: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        void import("./_core/blogNotifications").then(({ notifyBlogComment }) => notifyBlogComment({ title: post[0].title, author: post[0].author, authorEmail: post[0].authorEmail, commenterName: input.authorName, comment: `Resposta: ${input.content}`, postId: post[0].id, slug: post[0].slug }).catch((error) => console.error("[Blog] Falha ao notificar resposta:", error)));
        return { success: true };
      }),
  }),

  // Search functionality
  search: router({ 
    products: publicProcedure
      .input(z.object({
        query: z.string(),
        limit: z.number().default(5),
      }))
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { products } = await import("../drizzle/schema");
        const { like, or, and, eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        
        const searchTerm = `%${input.query}%`;
        const results = await db.select().from(products)
          .where(
            and(
              eq(products.isActive, 1),
              or(
                like(products.name, searchTerm),
                like(products.shortDescription, searchTerm),
                like(products.description, searchTerm)
              )
            )
          )
          .limit(input.limit);
        
        return results;
      }),
  }),

  // Sales counter for social proof
  salesCounter: router({
    get: publicProcedure.query(async () => {
      const { getDb } = await import("./db");
      const { salesCounterSettings, orders } = await import("../drizzle/schema");
      const { gte, count } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) throw new Error("Database not available");
      
      // Get settings
      const settings = await db.select().from(salesCounterSettings).limit(1);
      const config = settings[0] || { baseCount: 0, isAutomatic: 1, displayPeriod: "today" };
      
      let totalCount = config.baseCount;
      
      if (config.isAutomatic === 1) {
        // Calculate date range based on period
        const now = new Date();
        let startDate: Date;
        
        switch (config.displayPeriod) {
          case "today":
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            break;
          case "week":
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
          case "month":
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            break;
          case "all":
          default:
            startDate = new Date(0); // Beginning of time
            break;
        }
        
        // Count orders in the period
        const result = await db.select({ count: count() })
          .from(orders)
          .where(gte(orders.createdAt, startDate));
        
        const ordersCount = result[0]?.count || 0;
        totalCount += ordersCount;
      }
      
      return {
        count: totalCount,
        period: config.displayPeriod,
        isAutomatic: config.isAutomatic === 1,
      };
    }),
    
    getSettings: adminProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new Error("Unauthorized");
      const { getDb } = await import("./db");
      const { salesCounterSettings } = await import("../drizzle/schema");
      const db = await getDb();
      if (!db) throw new Error("Database not available");
      
      const settings = await db.select().from(salesCounterSettings).limit(1);
      return settings[0] || { id: 0, baseCount: 0, isAutomatic: 1, displayPeriod: "today" };
    }),
    
    updateSettings: adminProcedure
      .input(z.object({
        baseCount: z.number(),
        isAutomatic: z.number(),
        displayPeriod: z.enum(["today", "week", "month", "all"]),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { salesCounterSettings } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        
        // Check if settings exist
        const existing = await db.select().from(salesCounterSettings).limit(1);
        
        if (existing.length > 0) {
          // Update existing
          await db.update(salesCounterSettings)
            .set({
              baseCount: input.baseCount,
              isAutomatic: input.isAutomatic,
              displayPeriod: input.displayPeriod,
            });
        } else {
          // Insert new
          await db.insert(salesCounterSettings).values({
            baseCount: input.baseCount,
            isAutomatic: input.isAutomatic,
            displayPeriod: input.displayPeriod,
          });
        }
        
        return { success: true };
      }),
  }),

  adminAffiliates: router({
    listWithdrawals: adminProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new Error("Unauthorized");
      const { getDb } = await import("./db");
      const { affiliateWithdrawals, users } = await import("../drizzle/schema");
      const { desc, eq } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return [];
      
      return db.select({
        id: affiliateWithdrawals.id,
        affiliateId: affiliateWithdrawals.affiliateId,
        amount: affiliateWithdrawals.amount,
        status: affiliateWithdrawals.status,
        paymentMethod: affiliateWithdrawals.paymentMethod,
        paymentDetails: affiliateWithdrawals.paymentDetails,
        createdAt: affiliateWithdrawals.createdAt,
        updatedAt: affiliateWithdrawals.updatedAt,
        affiliateName: users.firstName,
        affiliateLastName: users.lastName,
        affiliateEmail: users.email,
        affiliateCode: users.affiliateCode,
      })
      .from(affiliateWithdrawals)
      .leftJoin(users, eq(affiliateWithdrawals.affiliateId, users.id))
      .orderBy(desc(affiliateWithdrawals.createdAt));
    }),

    updateWithdrawalStatus: adminProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["completed", "rejected"]),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getDb, updateAffiliateBalance } = await import("./db");
        const { affiliateWithdrawals } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        // Se rejeitado, devolver saldo
        if (input.status === "rejected") {
          const withdrawal = await db.select().from(affiliateWithdrawals).where(eq(affiliateWithdrawals.id, input.id)).limit(1);
          if (withdrawal.length > 0 && withdrawal[0].status === "pending") {
            await updateAffiliateBalance(withdrawal[0].affiliateId, withdrawal[0].amount);
          }
        }

        return db.update(affiliateWithdrawals).set({ status: input.status }).where(eq(affiliateWithdrawals.id, input.id));
      }),

    listAffiliates: adminProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new Error("Unauthorized");
      const { getDb } = await import("./db");
      const { users } = await import("../drizzle/schema");
      const { isNotNull, desc } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return [];
      
      // Buscar usuários que têm código de afiliado
      return db.select().from(users)
        .where(isNotNull(users.affiliateCode))
        .orderBy(desc(users.affiliateBalance));
    }),

    getAffiliateDetail: adminProcedure
      .input(z.object({ affiliateId: z.number() }))
      .query(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { affiliateCommissions, affiliateWithdrawals, orders, users } = await import("../drizzle/schema");
        const { eq, and, desc, sql } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return null;

        // Get affiliate user info
        const [affiliate] = await db.select().from(users).where(eq(users.id, input.affiliateId)).limit(1);
        if (!affiliate) return null;

        // Get commissions for this affiliate
        const commissions = await db.select({
          id: affiliateCommissions.id,
          orderId: affiliateCommissions.orderId,
          amount: affiliateCommissions.amount,
          status: affiliateCommissions.status,
          createdAt: affiliateCommissions.createdAt,
        }).from(affiliateCommissions)
          .where(eq(affiliateCommissions.affiliateId, input.affiliateId))
          .orderBy(desc(affiliateCommissions.createdAt))
          .limit(50);

        // Get withdrawals for this affiliate
        const withdrawals = await db.select({
          id: affiliateWithdrawals.id,
          amount: affiliateWithdrawals.amount,
          status: affiliateWithdrawals.status,
          paymentMethod: affiliateWithdrawals.paymentMethod,
          createdAt: affiliateWithdrawals.createdAt,
        }).from(affiliateWithdrawals)
          .where(eq(affiliateWithdrawals.affiliateId, input.affiliateId))
          .orderBy(desc(affiliateWithdrawals.createdAt))
          .limit(50);

        // Get sales made through this affiliate code
        const sales = await db.select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          totalAmount: orders.totalAmount,
          status: orders.status,
          createdAt: orders.createdAt,
        }).from(orders)
          .where(eq(orders.affiliateCode, affiliate.affiliateCode!))
          .orderBy(desc(orders.createdAt))
          .limit(50);

        // Calculate stats
        const totalCommissionsEarned = commissions.reduce((sum, c) => sum + c.amount, 0);
        const totalWithdrawn = withdrawals.filter(w => w.status === 'completed').reduce((sum, w) => sum + w.amount, 0);
        const totalSalesAmount = sales.reduce((sum, s) => sum + s.totalAmount, 0);

        return {
          affiliate,
          commissions,
          withdrawals,
          sales,
          stats: {
            totalCommissionsEarned,
            totalWithdrawn,
            currentBalance: affiliate.affiliateBalance || 0,
            totalSalesAmount,
            totalSalesCount: sales.length,
          },
        };
      }),

    listCommissions: adminProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new Error("Unauthorized");
      const { getDb } = await import("./db");
      const { affiliateCommissions, users, orders } = await import("../drizzle/schema");
      const { desc, eq } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return [];

      return db.select({
        id: affiliateCommissions.id,
        affiliateId: affiliateCommissions.affiliateId,
        affiliateName: users.firstName,
        affiliateLastName: users.lastName,
        affiliateEmail: users.email,
        affiliateCode: users.affiliateCode,
        orderId: affiliateCommissions.orderId,
        orderNumber: orders.orderNumber,
        amount: affiliateCommissions.amount,
        status: affiliateCommissions.status,
        createdAt: affiliateCommissions.createdAt,
      })
      .from(affiliateCommissions)
      .leftJoin(users, eq(affiliateCommissions.affiliateId, users.id))
      .leftJoin(orders, eq(affiliateCommissions.orderId, orders.id))
      .orderBy(desc(affiliateCommissions.createdAt));
    }),

    getStats: adminProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new Error("Unauthorized");
      const { getDb } = await import("./db");
      const { affiliateWithdrawals, affiliateCommissions, users, orders } = await import("../drizzle/schema");
      const { sql, isNotNull, eq, and } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return { totalCommissions: 0, pendingWithdrawals: 0, totalAffiliates: 0, totalSales: 0, totalBalance: 0 };

      const [commissions] = await db.select({ 
        total: sql<number>`COALESCE(sum(${affiliateCommissions.amount}), 0)` 
      }).from(affiliateCommissions).where(eq(affiliateCommissions.status, 'valid'));

      const [withdrawals] = await db.select({ 
        count: sql<number>`count(*)` 
      }).from(affiliateWithdrawals).where(eq(affiliateWithdrawals.status, 'pending'));

      const [affiliatesCount] = await db.select({ 
        count: sql<number>`count(*)` 
      }).from(users).where(isNotNull(users.affiliateCode));

      const [salesCount] = await db.select({
        count: sql<number>`count(*)`
      }).from(orders).where(isNotNull(orders.affiliateCode));

      const [balanceSum] = await db.select({
        total: sql<number>`COALESCE(sum(${users.affiliateBalance}), 0)`
      }).from(users).where(isNotNull(users.affiliateCode));

        return {
          totalCommissions: Number(commissions?.total) || 0,
          pendingWithdrawals: withdrawals?.count || 0,
          totalAffiliates: affiliatesCount?.count || 0,
          totalSales: salesCount?.count || 0,
          totalBalance: Number(balanceSum?.total) || 0,
        };
      }),
    }), // Este fecha o sub-router anterior

// ========== VERIFICAÇÃO DE ID FREE FIRE ==========
freefire: router({
  verifyId: publicProcedure
    .input(
      z.object({
        uid: z
          .string()
          .min(1, "ID é obrigatório")
          .regex(/^\d+$/, "ID deve conter apenas números"),
      })
    )
    .mutation(async ({ input }) => {
      const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY?.trim() || "";
      if (!RAPIDAPI_KEY) throw new Error("Serviço de verificação temporariamente indisponível.");
      const RAPIDAPI_HOST = "check-id-game1.p.rapidapi.com";
      const url = `https://${RAPIDAPI_HOST}/api/game/free-fire-global-2?id=${encodeURIComponent(input.uid)}`;

      try {
        const res = await fetch(url, {
          method: "GET",
          headers: {
            "x-rapidapi-key": RAPIDAPI_KEY,
            "x-rapidapi-host": RAPIDAPI_HOST,
          },
          signal: AbortSignal.timeout(12000), // 12 segundos para garantir
        });

        if (!res.ok) {
          throw new Error("O servidor de verificação está fora do ar. Tente novamente.");
        }

        const result = await res.json();

        // Baseado no seu exemplo: result.status deve ser true e result.data.username deve existir
        if (result.status === true && result.data && result.data.username) {
          return {
            success: true,
            verified: true,
            uid: input.uid,
            nickname: result.data.username, // <--- Aqui está a correção principal
            level: result.data.level,
            region: result.data.region,
            source: "MD Recargas",
          };
        } 
        
        // Caso a API responda mas não encontre o ID (ex: "ID Not Found")
        if (result.message && result.message.toLowerCase().includes("not found")) {
          throw new Error("ID não encontrado. Verifique se o número está correto.");
        }

        throw new Error("Não foi possível localizar o apelido para este ID.");

      } catch (error: any) {
        console.error("[FreeFire Check Error]:", error);
        
        // Se for erro de timeout (lentidão da API)
        if (error.name === 'TimeoutError') {
          throw new Error("A API demorou muito para responder. Tente novamente.");
        }

        throw new Error(error.message || "Erro inesperado ao verificar ID.");
      }
    }),
  
  // Salvar ID do Free Fire após verificação bem-sucedida
  saveId: protectedProcedure
    .input(
      z.object({
        playerId: z.string().min(1, "ID do jogador é obrigatório"),
        playerNickname: z.string().min(1, "Nickname é obrigatório"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { saveFreeFireId } = await import("./db");
      try {
        await saveFreeFireId(ctx.user.id, input.playerId, input.playerNickname);
        return { success: true };
      } catch (error: any) {
        console.error("[FreeFire Save Error]:", error);
        throw new Error(error.message || "Erro ao salvar ID do Free Fire");
      }
    }),
  
  // Listar IDs salvos do usuário
  listSavedIds: protectedProcedure.query(async ({ ctx }) => {
    const { getUserFreeFireIds } = await import("./db");
    try {
      const ids = await getUserFreeFireIds(ctx.user.id);
      return ids;
    } catch (error: any) {
      console.error("[FreeFire List Error]:", error);
      throw new Error(error.message || "Erro ao listar IDs salvos");
    }
  }),
  
  // Remover ID salvo
  removeId: protectedProcedure
    .input(z.number())
    .mutation(async ({ input, ctx }) => {
      const { deleteFreeFireId } = await import("./db");
      try {
        await deleteFreeFireId(input, ctx.user.id);
        return { success: true };
      } catch (error: any) {
        console.error("[FreeFire Remove Error]:", error);
        throw new Error(error.message || "Erro ao remover ID do Free Fire");
      }
    }),
}), // Fecha o router do freefire

  marketing: router({
    listCampaignTemplates: adminProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new Error("Unauthorized");
      const { EMAIL_TEMPLATE_PRESETS } = await import("./_core/emailTemplates");
      return EMAIL_TEMPLATE_PRESETS;
    }),

    generateDraft: adminProcedure
      .input(z.object({
        audience: z.enum(["marketing", "affiliate"]).default("marketing"),
        objective: z.string().trim().min(5).max(500),
        offer: z.string().trim().max(500).optional(),
        product: z.string().trim().max(250).optional(),
        tone: z.string().trim().max(80).default("profissional e comercial"),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { generateMarketingDraft } = await import("./_core/marketingAi");
        return generateMarketingDraft({ ...input, language: "pt-AO" });
      }),

    sendCampaign: adminProcedure
      .input(z.object({
        emails: z.array(z.string().email()).min(1).max(200),
        subject: z.string().trim().min(1).max(120),
        preheader: z.string().trim().max(180).optional(),
        body: z.string().trim().min(1).max(3000),
        ctaLabel: z.string().trim().min(1).max(60),
        ctaUrl: z.string().trim().max(500).optional(),
        heroImageUrl: z.string().trim().max(500).optional(),
        secondaryImageUrl: z.string().trim().max(500).optional(),
        generatedHtml: z.string().max(36000).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getAllLeads } = await import("./db_marketing");
        const { sendEmailDetailed } = await import("./_core/email");
        const { renderGeneratedMarketingCampaignHTML, generateMarketingCampaignText } = await import("./_core/emailTemplates");
        const leads = await getAllLeads();
        const allowedEmails = new Set(leads.filter((lead: any) => lead.email && lead.emailMarketingPermission === "subscribed").map((lead: any) => String(lead.email).toLowerCase()));
        const recipients = input.emails.filter((email) => allowedEmails.has(email.toLowerCase()));
        const results = [];
        for (const email of recipients) {
          const data = { recipientName: null, subject: input.subject, preheader: input.preheader, body: input.body, ctaLabel: input.ctaLabel, ctaUrl: input.ctaUrl || "https://recargas.morasio.online", heroImageUrl: input.heroImageUrl, secondaryImageUrl: input.secondaryImageUrl };
          const result = await sendEmailDetailed({ to: email, subject: input.subject, text: generateMarketingCampaignText(data), html: renderGeneratedMarketingCampaignHTML(data, input.generatedHtml), fromType: "noreply" });
          results.push({ email, success: result.success, error: result.error });
        }
        return { requested: input.emails.length, authorized: recipients.length, sent: results.filter((item) => item.success).length, failed: results.filter((item) => !item.success).length, results };
      }),

    previewCampaign: adminProcedure
      .input(z.object({
        subject: z.string().trim().min(1).max(120),
        preheader: z.string().trim().max(180).optional(),
        body: z.string().trim().min(1).max(3000),
        ctaLabel: z.string().trim().min(1).max(60),
        ctaUrl: z.string().trim().max(500).optional(),
        heroImageUrl: z.string().trim().max(500).optional(),
        secondaryImageUrl: z.string().trim().max(500).optional(),
        generatedHtml: z.string().max(36000).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { renderGeneratedMarketingCampaignHTML, generateMarketingCampaignText } = await import("./_core/emailTemplates");
        const data = { recipientName: "Jogador MD", subject: input.subject, preheader: input.preheader, body: input.body, ctaLabel: input.ctaLabel, ctaUrl: input.ctaUrl || "https://recargas.morasio.online", heroImageUrl: input.heroImageUrl, secondaryImageUrl: input.secondaryImageUrl };
        return { html: renderGeneratedMarketingCampaignHTML(data, input.generatedHtml), text: generateMarketingCampaignText(data) };
      }),

    authorizeAllEmails: adminProcedure.mutation(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new Error("Unauthorized");
      const { getAllLeads, setManualLeadEmailPermission } = await import("./db_marketing");
      const leads = await getAllLeads();
      const unique = new Map<string, { email: string; name: string }>();
      leads.forEach((lead) => {
        if (lead.email) unique.set(lead.email.toLowerCase(), { email: lead.email, name: lead.name });
      });
      let created = 0;
      let updated = 0;
      for (const lead of unique.values()) {
        const result = await setManualLeadEmailPermission(lead.email, "subscribed", lead.name);
        created += result.created;
        updated += result.updated;
      }
      return { requested: unique.size, created, updated };
    }),

    getLeads: adminProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new Error("Unauthorized");
      const { getAllLeads } = await import("./db_marketing");
      return getAllLeads();
    }),

    importContacts: adminProcedure
      .input(z.array(z.object({
        name: z.string().trim().max(255).optional(),
        email: z.string().trim().max(320).optional(),
        phone: z.string().trim().max(50).optional(),
        emailMarketingPermission: z.enum(["subscribed", "permission_required"]).optional(),
        whatsappMarketingPermission: z.enum(["subscribed", "permission_required"]).optional(),
      })).min(1).max(500))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { importManualLeads } = await import("./db_marketing");
        return importManualLeads(input);
      }),

      setEmailPermission: adminProcedure
        .input(z.object({ email: z.string().email(), name: z.string().trim().max(255).optional(), permission: z.enum(["subscribed", "permission_required"]) }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { setManualLeadEmailPermission } = await import("./db_marketing");
          return setManualLeadEmailPermission(input.email, input.permission, input.name);
        }),

      deleteContact: adminProcedure
      .input(z.object({ id: z.string().regex(/^manual_\d+$/) }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { deleteManualLead } = await import("./db_marketing");
        await deleteManualLead(Number(input.id.replace("manual_", "")));
        return { success: true };
      }),
  }),
  upload: router({
    uploadImage: protectedProcedure
      .input(z.object({
        fileData: z.string().min(1).max(MAX_PROOF_BASE64_LENGTH),
        fileName: z.string().trim().min(1).max(255),
        mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
      }))
      .mutation(async ({ input }) => {
        const { storagePut } = await import("./storage");
        const buffer = decodeProofUpload(input.fileData, input.mimeType);
        const safeName = sanitizeUploadFilename(input.fileName);
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 10000);
        const fileKey = `uploads/${timestamp}-${random}-${safeName}`;
        
        const { url } = await storagePut(fileKey, buffer, input.mimeType);
        return { url, fileKey };
      }),
  }),
}); // Fecha o appRouter principal

export type AppRouter = typeof appRouter;
