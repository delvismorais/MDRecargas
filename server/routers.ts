import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";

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
    register: publicProcedure
      .input(z.object({
        email: z.string().email(),
        password: z.string().min(6),
        confirmPassword: z.string().min(6),
        firstName: z.string(),
        lastName: z.string(),
        phone: z.string(),
      }))
      .mutation(async ({ input }) => {
        const { getUserByEmail, createUser } = await import("./db");
        const bcrypt = await import("bcryptjs");
        
        // Check if user already exists
        const existingUser = await getUserByEmail(input.email);
        if (existingUser) throw new Error("Email ja registrado");
        
        // Validate passwords match
        if (input.password !== input.confirmPassword) throw new Error("Senhas nao correspondem");
        
        // Hash password
        const hashedPassword = await bcrypt.hash(input.password, 10);
        
        // Create user
        const result = await createUser({
          openId: `local_${input.email}`,
          email: input.email,
          password: hashedPassword,
          firstName: input.firstName,
          lastName: input.lastName,
          phone: input.phone,
          loginMethod: "local",
          role: "user",
        });
        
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
        
        // Create JWT session token using SDK
        const { sdk } = await import("./_core/sdk");
        const sessionToken = await sdk.createSessionToken(user.openId, {
          name: user.firstName || user.name || "",
        });
        
        // Set session cookie with maxAge
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, sessionToken, {
          ...cookieOptions,
          maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year in milliseconds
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
      const { getUserGameData } = await import("./db");
      return getUserGameData(ctx.user.id);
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
        return updateUserGameData(gameDataId, updateData);
      }),
    
    deleteGameData: protectedProcedure
      .input(z.number())
      .mutation(async ({ input }) => {
        const { deleteUserGameData } = await import("./db");
        return deleteUserGameData(input);
      }),
    
    orders: protectedProcedure.query(async ({ ctx }) => {
      const { getUserOrders } = await import("./db");
      return getUserOrders(ctx.user.id);
    }),
  }),

  // Public routes
  categories: router({
    list: publicProcedure.query(async () => {
      const { getAllCategories } = await import("./db");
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
  }),

  orders: router({
    create: publicProcedure
      .input(z.object({
        customerName: z.string(),
        customerEmail: z.string().email().optional(),
        customerPhone: z.string(),
        playerId: z.string(),
        playerNickname: z.string().optional(),
        gameName: z.string(),
        productId: z.number(),
        productName: z.string(),
        productPrice: z.number(),
        quantity: z.number().default(1),
        totalAmount: z.number(),
        paymentMethod: z.enum(["express", "paypay", "unitel", "iban_bai", "iban_bfa", "presencial", "whatsapp"]),
        notes: z.string().optional(),
        proofUrl: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          const { createOrder, createOrderItem, getOrderByNumber } = await import("./db");
          const { notifyOwner } = await import("./_core/notification");
          
          // Generate order number
          const orderNumber = `MD${Date.now()}${Math.floor(Math.random() * 1000)}`;
          
          const {
            customerName,
            customerEmail,
            customerPhone,
            totalAmount,
            paymentMethod,
            notes,
            proofUrl,
            // Item-specific fields
            playerId,
            playerNickname,
            gameName,
            productId,
            productName,
            productPrice,
            quantity,
          } = input;

          const orderData = {
            orderNumber,
            userId: ctx.user?.id ?? null,
            customerName,
            customerEmail: customerEmail || null,
            customerPhone,
            totalAmount,
            paymentMethod,
            notes: notes || null,
            proofUrl: proofUrl || null,
            status: "pending" as const,
          };

          await createOrder(orderData);

          const order = await getOrderByNumber(orderNumber);
          if (!order) throw new Error("Failed to create order");

          await createOrderItem({
            orderId: order.id,
            productId,
            productName,
            productPrice,
            quantity,
            gameName,
            playerId,
            playerNickname: playerNickname || null,
          });
          
          // Notify owner
          const paymentMethodNames: Record<string, string> = {
            express: "Express",
            paypay: "PayPay AO",
            unitel: "Unitel Money",
            iban_bai: "IBAN Banco Bai",
            iban_bfa: "IBAN Banco BFA",
            presencial: "Pagamento Presencial",
            whatsapp: "WhatsApp",
          };
          
          try {
            await notifyOwner({
              title: `Novo Pedido: ${orderNumber}`,
              content: `Cliente: ${input.customerName}\nJogo: ${input.gameName}\nProduto: ${input.productName}\nPreço: ${(input.totalAmount / 100).toFixed(2)} Kz\nID: ${input.playerId}\nNickname: ${input.playerNickname || "N/A"}\nMétodo de Pagamento: ${paymentMethodNames[input.paymentMethod]}\nTelefone: ${input.customerPhone}`,
            });
          } catch (notificationError) {
            console.error("Erro ao enviar notificação do pedido:", notificationError);
          }
          
          // Notify customer via email if email is provided
          if (input.customerEmail) {
            try {
              const { sendEmail } = await import("./_core/email");
              await sendEmail({
                to: input.customerEmail,
                subject: `Pedido Confirmado - ${orderNumber}`,
                text: `Olá ${input.customerName},\n\nSeu pedido foi recebido com sucesso!\n\nNúmero do Pedido: ${orderNumber}\nJogo: ${input.gameName}\nProduto: ${input.productName}\nValor: ${(input.totalAmount / 100).toFixed(2)} Kz\nMétodo de Pagamento: ${paymentMethodNames[input.paymentMethod]}\n\nAcompanhe seu pedido através do nosso site.\n\nObrigado por sua compra!\n\nMorásio Digital`,
              });
            } catch (emailError) {
              console.error("Erro ao enviar email ao cliente:", emailError);
            }
          }
          
          // Notify customer via WhatsApp if phone is provided
          if (input.customerPhone) {
            try {
              const { sendWhatsappMessage } = await import("./_core/whatsapp");
              await sendWhatsappMessage({
                to: input.customerPhone,
                message: `Olá ${input.customerName}!\n\nSeu pedido foi confirmado!\n\n📦 Número do Pedido: ${orderNumber}\n🎮 Jogo: ${input.gameName}\n🛍️ Produto: ${input.productName}\n💰 Valor: ${(input.totalAmount / 100).toFixed(2)} Kz\n💳 Método: ${paymentMethodNames[input.paymentMethod]}\n\nAcompanhe seu pedido no nosso site.\n\nObrigado!`,
              });
            } catch (whatsappError) {
              console.error("Erro ao enviar WhatsApp ao cliente:", whatsappError);
            }
          }
          
          return { orderNumber };
        } catch (error) {
          console.error("Erro ao criar pedido:", error);
          throw new Error("Erro ao criar pedido. Verifique os logs para mais detalhes.");
        }
      }),
    
    getByNumber: publicProcedure
      .input(z.string())
      .query(async ({ input }) => {
        const { getOrderByNumberWithItems } = await import("./db");
        return getOrderByNumberWithItems(input);
      }),
    
    uploadProof: publicProcedure
      .input(z.object({
        orderNumber: z.string(),
        fileData: z.string(), // base64
        fileName: z.string(),
        mimeType: z.string(),
      }))
      .mutation(async ({ input }) => {
        const { getOrderByNumber } = await import("./db");
        const { getDb } = await import("./db");
        const { storagePut } = await import("./storage");
        const { orders } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        
        const order = await getOrderByNumber(input.orderNumber);
        if (!order) throw new Error("Order not found");
        
        // Upload to S3
        const buffer = Buffer.from(input.fileData, "base64");
        const fileKey = `order-proofs/${input.orderNumber}-${Date.now()}-${input.fileName}`;
        const { url } = await storagePut(fileKey, buffer, input.mimeType);
        
        // Update order
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        await db.update(orders).set({ proofUrl: url, proofFileKey: fileKey }).where(eq(orders.id, order.id));
        
        return { url };
      }),
  }),


    createBatch: publicProcedure
      .input(z.object({
        customerName: z.string(),
        customerEmail: z.string().email().optional(),
        customerPhone: z.string(),
        totalAmount: z.number(),
        paymentMethod: z.enum(["express", "paypay", "unitel", "iban_bai", "iban_bfa", "presencial", "whatsapp"]),
        notes: z.string().optional(),
        proofUrl: z.string().optional(),
        items: z.array(z.object({
          productId: z.number(),
          productName: z.string(),
          productPrice: z.number(),
          quantity: z.number().default(1),
          gameName: z.string(),
          playerId: z.string(),
          playerNickname: z.string().optional(),
        })),
      }))
      .mutation(async ({ input, ctx }) => {
        const { createOrder, createOrderItem, getOrderByNumber } = await import("./db");
        const { notifyOwner } = await import("./_core/notification");
        
        const orderNumber = `MD${Date.now()}${Math.floor(Math.random() * 1000)}`;
        
        const orderData = {
          orderNumber,
          customerName: input.customerName,
          customerEmail: input.customerEmail || null,
          customerPhone: input.customerPhone,
          totalAmount: input.totalAmount,
          paymentMethod: input.paymentMethod,
          notes: input.notes || null,
          proofUrl: input.proofUrl || null,
          userId: ctx.user?.id ?? null,
          status: "pending" as const,
        };
        
        await createOrder(orderData);
        
        const order = await getOrderByNumber(orderNumber);
        if (!order) throw new Error("Failed to create order");
        
        // Use Promise.all for parallel processing of order items
        await Promise.all(
          input.items.map((item) =>
            createOrderItem({
              orderId: order.id,
              productId: item.productId,
              productName: item.productName,
              productPrice: item.productPrice,
              quantity: item.quantity,
              gameName: item.gameName,
              playerId: item.playerId,
              playerNickname: item.playerNickname || null,
            })
          )
        )
        
        const paymentMethodNames: Record<string, string> = {
          express: "Express",
          paypay: "PayPay AO",
          unitel: "Unitel Money",
          iban_bai: "IBAN Banco Bai",
          iban_bfa: "IBAN Banco BFA",
          presencial: "Pagamento Presencial",
          whatsapp: "WhatsApp",
        };
        
        let itemsDescription = "";
        for (const item of input.items) {
          itemsDescription += `\n• ${item.gameName} - ${item.productName} (ID: ${item.playerId}, Nick: ${item.playerNickname || "N/A"})`;
        }
        
        await notifyOwner({
          title: `Novo Pedido: ${orderNumber}`,
          content: `Cliente: ${input.customerName}\nTelefone: ${input.customerPhone}\nEmail: ${input.customerEmail || "N/A"}\nMétodo de Pagamento: ${paymentMethodNames[input.paymentMethod]}\nValor Total: ${(input.totalAmount / 100).toFixed(2)} Kz\nItens:${itemsDescription}${input.notes ? `\nObservações: ${input.notes}` : ""}`,
        });
        
        // Notify customer via email if email is provided
        if (input.customerEmail) {
          try {
            const { sendEmail } = await import("./_core/email");
            await sendEmail({
              to: input.customerEmail,
              subject: `Pedido Confirmado - ${orderNumber}`,
              text: `Olá ${input.customerName},\n\nSeu pedido foi recebido com sucesso!\n\nNúmero do Pedido: ${orderNumber}\nValor Total: ${(input.totalAmount / 100).toFixed(2)} Kz\nMétodo de Pagamento: ${paymentMethodNames[input.paymentMethod]}\n\nItens do Pedido:${itemsDescription}\n\nAcompanhe seu pedido através do nosso site.\n\nObrigado por sua compra!\n\nMorásio Digital`,
            });
          } catch (emailError) {
            console.error("Erro ao enviar email ao cliente:", emailError);
          }
        }
        
        // Notify customer via WhatsApp if phone is provided
        if (input.customerPhone) {
          try {
            const { sendWhatsappMessage } = await import("./_core/whatsapp");
            await sendWhatsappMessage({
              to: input.customerPhone,
              message: `Olá ${input.customerName}!\n\nSeu pedido foi confirmado!\n\n📦 Número do Pedido: ${orderNumber}\n💰 Valor Total: ${(input.totalAmount / 100).toFixed(2)} Kz\n💳 Método: ${paymentMethodNames[input.paymentMethod]}\n\nAcompanhe seu pedido no nosso site.\n\nObrigado!`,
            });
          } catch (whatsappError) {
            console.error("Erro ao enviar WhatsApp ao cliente:", whatsappError);
          }
        }
        
        return { orderNumber, orderId: order.id };
      }),
    
    getItems: publicProcedure
      .input(z.number())
      .query(async ({ input }) => {
        const { getOrderItems } = await import("./db");
        return getOrderItems(input);
      }),
  // Admin routes
  admin: router({
    // Products management
    products: router({
      list: protectedProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getAllProducts } = await import("./db");
        return getAllProducts();
      }),
      
      create: protectedProcedure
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
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { products } = await import("../drizzle/schema");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.insert(products).values(input);
        }),
      
      update: protectedProcedure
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
      
      delete: protectedProcedure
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
      
      uploadImage: protectedProcedure
        .input(z.object({
          fileData: z.string(),
          fileName: z.string(),
          mimeType: z.string(),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { storagePut } = await import("./storage");
          
          const buffer = Buffer.from(input.fileData, "base64");
          const timestamp = Date.now();
          const random = Math.floor(Math.random() * 10000);
          const fileKey = `products/${timestamp}-${random}-${input.fileName}`;
          
          const { url } = await storagePut(fileKey, buffer, input.mimeType);
          return { url, fileKey };
        }),
    }),
    
    // Categories management
    categories: router({
      list: protectedProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { categories } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) return [];
        return db.select().from(categories);
      }),
      
      create: protectedProcedure
        .input(z.object({
          name: z.string(),
          slug: z.string(),
          description: z.string().optional(),
          imageUrl: z.string().optional(),
          isActive: z.number().default(1),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getDb } = await import("./db");
          const { categories } = await import("../drizzle/schema");
          const db = await getDb();
          if (!db) throw new Error("Database not available");
          return db.insert(categories).values(input);
        }),
      
      update: protectedProcedure
        .input(z.object({
          id: z.number(),
          data: z.object({
            name: z.string().optional(),
            slug: z.string().optional(),
            description: z.string().optional(),
            imageUrl: z.string().optional(),
            isActive: z.number().optional(),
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
      
      delete: protectedProcedure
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
    
    // Orders management
    orders: router({
      list: protectedProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getAllOrders } = await import("./db");
        return getAllOrders();
      }),
      
      updateStatus: protectedProcedure
        .input(z.object({
          orderId: z.number(),
          status: z.enum(["pending", "paid", "processing", "completed", "cancelled"]),
          adminNotes: z.string().optional(),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { updateOrderStatus } = await import("./db");
          return updateOrderStatus(input.orderId, input.status, input.adminNotes);
        }),
      
      stats: protectedProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getAllOrders } = await import("./db");
        const orders = await getAllOrders();
        
        const totalOrders = orders.length;
        const totalRevenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
        const pendingOrders = orders.filter(o => o.status === "pending").length;
        const completedOrders = orders.filter(o => o.status === "completed").length;
        
        return {
          totalOrders,
          totalRevenue,
          pendingOrders,
          completedOrders,
        };
      }),
    }),

    // Banners management
    banners: router({
      list: protectedProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { banners } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) return [];
        return db.select().from(banners);
      }),
      
      create: protectedProcedure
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
      
      update: protectedProcedure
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
      
      delete: protectedProcedure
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
      list: protectedProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { popups } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) return [];
        return db.select().from(popups);
      }),
      
      create: protectedProcedure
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
      
      update: protectedProcedure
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
      
      delete: protectedProcedure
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
    
    // Admin management
    admins: router({
      createAdmin: protectedProcedure
        .input(z.object({
          email: z.string().email(),
          password: z.string().min(6),
          firstName: z.string(),
          lastName: z.string(),
        }))
        .mutation(async ({ input, ctx }) => {
          if (ctx.user.role !== "admin") throw new Error("Unauthorized");
          const { getUserByEmail, createUser } = await import("./db");
          const bcrypt = await import("bcryptjs");
          
          const existingUser = await getUserByEmail(input.email);
          if (existingUser) throw new Error("Email ja registrado");
          
          const hashedPassword = await bcrypt.hash(input.password, 10);
          
          await createUser({
            openId: `admin_${input.email}`,
            email: input.email,
            password: hashedPassword,
            firstName: input.firstName,
            lastName: input.lastName,
            loginMethod: "local",
            role: "admin",
          });
          
          return { success: true };
        }),
    }),
  }),

  // Notifications
  notifications: router({
    getByOrderId: publicProcedure
      .input(z.number())
      .query(async ({ input }) => {
        const { getNotificationsByOrderId } = await import("./db");
        return getNotificationsByOrderId(input);
      }),
    
    getByUserId: protectedProcedure
      .query(async ({ ctx }) => {
        const { getNotificationsByUserId } = await import("./db");
        return getNotificationsByUserId(ctx.user.id);
      }),
    
    markAsRead: protectedProcedure
      .input(z.number())
      .mutation(async ({ input }) => {
        const { markNotificationAsRead } = await import("./db");
        return markNotificationAsRead(input);
      }),
  }),

  apiConfig: router({
    getAll: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new Error("Unauthorized");
      const { getAllApiConfigurations } = await import("./db");
      return getAllApiConfigurations();
    }),
    
    getByProvider: protectedProcedure
      .input(z.string())
      .query(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { getApiConfiguration } = await import("./db");
        return getApiConfiguration(input);
      }),
    
    updateWhatsApp: protectedProcedure
      .input(z.object({
        accountId: z.string().optional(),
        phoneNumberId: z.string().optional(),
        accessToken: z.string().optional(),
        isActive: z.number().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const { createOrUpdateApiConfiguration } = await import("./db");
        return createOrUpdateApiConfiguration("whatsapp", input);
      }),
  }),
  chat: router({
    sendMessage: publicProcedure
      .input(z.object({
        message: z.string(),
      }))
      .mutation(async ({ input }) => {
               const { invokeLLM, Tool } = await import("./_core/llm");
        const { getActiveProducts, getActiveBanners, getDb } = await import("./db");

        // 1. Ferramenta para buscar metadados/informações do site
        const searchSiteMetadata: Tool = {
          type: "function",
          function: {
            name: "search_site_metadata",
            description: "Busca informações atualizadas sobre produtos ativos, banners promocionais e políticas da loja para responder perguntas do cliente. Use esta ferramenta antes de responder a perguntas sobre produtos, promoções ou políticas.",
            parameters: {
              type: "object",
              properties: {
                query: {
                  type: "string",
                  description: "A consulta de busca do usuário, por exemplo, 'quais são os produtos mais vendidos' ou 'política de devolução'."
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
            description: "Busca posts recentes do blog para responder perguntas sobre conteúdo, notícias, tutoriais ou artigos publicados no site. Use esta ferramenta quando o cliente perguntar sobre posts, artigos ou conteúdo do blog.",
            parameters: {
              type: "object",
              properties: {
                query: {
                  type: "string",
                  description: "A consulta de busca do usuário sobre posts do blog."
                }
              },
              required: ["query"]
            }
          }
        };





        // 3. Implementação das        const availableTools: Record<string, (args: any) => Promise<string>> = {
          search_site_metadata: async ({ query }: { query: string }) => {
            const products = await getActiveProducts();
            const banners = await getActiveBanners();
            
            let result = "Informações do Site:\n\n";
            
            result += "Produtos Ativos:\n";
            if (products.length > 0) {
              products.slice(0, 5).forEach(p => { // Limitar a 5 para não sobrecarregar o contexto
                result += `- ${p.name} (Preço: ${(p.price / 100).toFixed(2)} Kz, Categoria: ${p.categoryName})\n`;
              });
              if (products.length > 5) result += `...e mais ${products.length - 5} produtos.\n`;
            } else {
              result += "Nenhum produto ativo encontrado.\n";
            }
            
            result += "\nBanners Promocionais:\n";
            if (banners.length > 0) {
              banners.slice(0, 3).forEach(b => {
                result += `- ${b.title} (Link: ${b.link})\n`;
              });
              if (banners.length > 3) result += `...e mais ${banners.length - 3} banners.\n`;
            } else {
              result += "Nenhum banner promocional ativo encontrado.\n";
            }
            
            return result;
          },
          
          search_blog_posts: async ({ query }: { query: string }) => {
            const db = await getDb();
            if (!db) return "Não foi possível acessar o banco de dados.";
            
            const { blogPosts } = await import("../drizzle/schema");
            const { desc, eq } = await import("drizzle-orm");
            
            // Buscar posts publicados recentes
            const posts = await db.select().from(blogPosts)
              .where(eq(blogPosts.isPublished, 1))
              .orderBy(desc(blogPosts.createdAt))
              .limit(5);
            
            let result = "Posts Recentes do Blog:\n\n";
            
            if (posts.length > 0) {
              posts.forEach(post => {
                result += `- ${post.title}\n`;
                if (post.excerpt) result += `  ${post.excerpt}\n`;
                if (post.category) result += `  Categoria: ${post.category}\n`;
                result += `  Autor: ${post.author || 'Morásio Digital'}\n\n`;
              });
            } else {
              result += "Nenhum post publicado encontrado.\n";
            }
            
            return result;
          }
        };amos devoluções para produtos digitais. Para outros produtos, entre em contato em até 7 dias.\n";
            result += "- Prazos de Entrega: Produtos digitais são entregues em até 1 hora após a confirmação do pagamento. Outros produtos, 2-5 dias úteis.\n";
            result += "- Métodos de Pagamento: Express, PayPay AO, Unitel Money, IBAN (BAI e BFA), Presencial.\n";

            return result;
          },
          
          search_blog_posts: async ({ query }: { query: string }) => {
            const db = await getDb();
            if (!db) return "Não foi possível acessar o banco de dados.";
            
            const { blogPosts } = await import("../drizzle/schema");
            const { desc, eq } = await import("drizzle-orm");
            
            // Buscar posts publicados recentes
            const posts = await db.select().from(blogPosts)
              .where(eq(blogPosts.isPublished, 1))
              .orderBy(desc(blogPosts.createdAt))
              .limit(5);
            
            let result = "Posts Recentes do Blog:\n\n";
            
            if (posts.length > 0) {
              posts.forEach(post => {
                result += `- ${post.title}\n`;
                if (post.excerpt) result += `  ${post.excerpt}\n`;
                if (post.category) result += `  Categoria: ${post.category}\n`;
                result += `  Autor: ${post.author || 'Morásio Digital'}\n\n`;
              });
            } else {
              result += "Nenhum post publicado encontrado.\n";
            }
            
            return result;
          },
          
          search_blog_posts: async ({ query }: { query: string }) => {
            const db = await getDb();
            if (!db) return "Não foi possível acessar o banco de dados.";
            
            const { blogPosts } = await import("../drizzle/schema");
            const { desc, eq } = await import("drizzle-orm");
            
            // Buscar posts publicados recentes
            const posts = await db.select().from(blogPosts)
              .where(eq(blogPosts.isPublished, 1))
              .orderBy(desc(blogPosts.createdAt))
              .limit(5);
            
            let result = "Posts Recentes do Blog:\n\n";
            
            if (posts.length > 0) {
              posts.forEach(post => {
                result += `- ${post.title}\n`;
                if (post.excerpt) result += `  ${post.excerpt}\n`;
                if (post.category) result += `  Categoria: ${post.category}\n`;
                result += `  Autor: ${post.author || 'Morásio Digital'}\n\n`;
              });
            } else {
              result += "Nenhum post publicado encontrado.\n";
            }
            
            return result;
          }
        };

        let messages = [
          {
            role: "system" as const,
            content: `Você é Freth RJA, assistente virtual da Morásio Digital. Você deve usar a ferramenta 'search_site_metadata' para buscar informações sobre produtos, promoções e políticas antes de responder a perguntas do cliente sobre esses tópicos.

Instruções importantes:
- NÃO se apresente em cada mensagem. Você já foi apresentado no início da conversa.
- Formate suas respostas com quebras de linha e organização clara
- Use listas numeradas ou com bullet points quando apropriado
- Seja conciso e profissional
- Responda sobre produtos, pagamentos, pedidos e políticas, usando as informações fornecidas pela ferramenta.

Quando a pergunta for complexa demais, sugira contato via WhatsApp: +244 973 929 712`,
          },
          {
            role: "user" as const,
            content: input.message,
          },
        ];

        let response = await invokeLLM({
          messages: messages,
          tools: [searchSiteMetadata, searchBlogPosts],
          toolChoice: "auto",
        });

        // Loop para lidar com chamadas de função
        while (response.choices?.[0]?.message?.tool_calls) {
          const toolCalls = response.choices[0].message.tool_calls;
          
          // Adiciona a chamada de função à lista de mensagens
          messages.push({
            role: "assistant" as const,
            content: "",
            tool_calls: toolCalls,
          });

          for (const call of toolCalls) {
            const toolFunction = availableTools[call.function.name];
            if (toolFunction) {
              const args = JSON.parse(call.function.arguments);
              const toolResult = await toolFunction(args);
              
              // Adiciona o resultado da função à lista de mensagens
              messages.push({
                role: "tool" as const,
                content: toolResult,
                name: call.function.name,
                tool_call_id: call.id,
              });
            }
          }

          // Invoca o LLM novamente com as novas mensagens
          response = await invokeLLM({
            messages: messages,
            tools: [searchSiteMetadata, searchBlogPosts],
            toolChoice: "auto",
          });
        }

        const content = response.choices?.[0]?.message?.content;
        const reply = typeof content === 'string' ? content : "Desculpe, não consegui processar sua pergunta. Por favor, tente novamente ou entre em contato via WhatsApp: +244 973 929 712";

        return { reply };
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

    update: protectedProcedure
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
        const { getDb } = await import("./db");
        const { blogPosts } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        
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

    submitPost: protectedProcedure
      .input(z.object({
        title: z.string(),
        excerpt: z.string().optional(),
        content: z.string(),
        imageUrl: z.string().optional(),
        authorAvatarUrl: z.string().optional(),
        category: z.string().optional(),
        gameNickname: z.string().optional(),
        gameId: z.string().optional(),
        authorName: z.string().optional(),
        authorNick: z.string().optional(),
        videoUrl: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { getDb } = await import("./db");
        const { blogPosts } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        
        const slug = input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const authorDisplay = input.authorNick ? `${input.authorName || ctx.user?.name} (${input.authorNick})` : input.authorName || ctx.user?.name || "Usuário";
        const result = await db.insert(blogPosts).values({
          title: input.title,
          slug,
          content: input.content,
          excerpt: input.excerpt,
          imageUrl: input.imageUrl,
          videoUrl: input.videoUrl,
          authorAvatarUrl: input.authorAvatarUrl,
          category: input.category,
          author: authorDisplay,
          isPublished: 0, // Requer aprovação
          viewCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        return { success: true, message: "Post enviado para revisão!" };
      }),

    delete: protectedProcedure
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

    toggleVisibility: protectedProcedure
      .input(z.object({
        id: z.number(),
        isPublished: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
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

    setViews: protectedProcedure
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
        if (!db) return { success: false };
        
        await db.update(blogPosts)
          .set({ viewCount: input.viewCount })
          .where(eq(blogPosts.id, input.id));
        
        return { success: true };
      }),

    setLikes: protectedProcedure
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
        if (!db) return { success: false };
        
        await db.update(blogPosts)
          .set({ likeCount: input.likeCount })
          .where(eq(blogPosts.id, input.id));
        
        return { success: true };
      }),

    createComment: publicProcedure
      .input(z.object({
        postId: z.number(),
        authorName: z.string().min(2),
        authorEmail: z.string().email(),
        content: z.string().min(1),
      }))
      .mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { blogComments } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) return { success: false };
        
        await db.insert(blogComments).values({
          postId: input.postId,
          authorName: input.authorName,
          authorEmail: input.authorEmail,
          content: input.content,
          isApproved: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        
        return { success: true, message: "Comentario enviado para aprovacao!" };
      }),

    createCommentAsAdmin: protectedProcedure
      .input(z.object({
        postId: z.number(),
        authorName: z.string().min(2),
        authorEmail: z.string().email(),
        content: z.string().min(1),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogComments } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) return { success: false };
        
        await db.insert(blogComments).values({
          postId: input.postId,
          authorName: input.authorName,
          authorEmail: input.authorEmail,
          content: input.content,
          isApproved: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        
        return { success: true, message: "Comentario criado e aprovado!" };
      }),

    getComments: publicProcedure
      .input(z.object({ postId: z.number() }))
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { blogComments, blogCommentReplies } = await import("../drizzle/schema");
        const { eq, and } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        
        const comments = await db.select().from(blogComments)
          .where(and(
            eq(blogComments.postId, input.postId),
            eq(blogComments.isApproved, 1)
          ));
        
        const commentsWithReplies = await Promise.all(
          comments.map(async (comment) => {
            const replies = await db.select().from(blogCommentReplies)
              .where(eq(blogCommentReplies.commentId, comment.id));
            return { ...comment, replies };
          })
        );
        
        return commentsWithReplies;
      }),

    getAllComments: protectedProcedure
      .query(async ({ ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogComments } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        
        return db.select().from(blogComments);
      }),

    approveComment: protectedProcedure
      .input(z.number())
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogComments } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return { success: false };
        
        await db.update(blogComments)
          .set({ isApproved: 1 })
          .where(eq(blogComments.id, input));
        
        return { success: true };
      }),

    deleteComment: protectedProcedure
      .input(z.number())
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogComments } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return { success: false };
        
        await db.delete(blogComments).where(eq(blogComments.id, input));
        
        return { success: true };
      }),

    getCommentsByStatus: protectedProcedure
      .input(z.object({ status: z.enum(["pending", "approved", "all"]) }))
      .query(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogComments } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        
        if (input.status === "pending") {
          return db.select().from(blogComments).where(eq(blogComments.isApproved, 0));
        } else if (input.status === "approved") {
          return db.select().from(blogComments).where(eq(blogComments.isApproved, 1));
        }
        return db.select().from(blogComments);
      }),

    approveCommentsBatch: protectedProcedure
      .input(z.object({ ids: z.array(z.number()) }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogComments } = await import("../drizzle/schema");
        const { inArray } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return { success: false };
        
        await db.update(blogComments)
          .set({ isApproved: 1 })
          .where(inArray(blogComments.id, input.ids));
        
        return { success: true };
      }),

    deleteCommentsBatch: protectedProcedure
      .input(z.object({ ids: z.array(z.number()) }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogComments } = await import("../drizzle/schema");
        const { inArray } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return { success: false };
        
        await db.delete(blogComments).where(inArray(blogComments.id, input.ids));
        
        return { success: true };
      }),

    createReply: protectedProcedure
      .input(z.object({
        commentId: z.number(),
        authorName: z.string().min(2),
        authorEmail: z.string().email(),
        content: z.string().min(1),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogCommentReplies } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) return { success: false };
        
        await db.insert(blogCommentReplies).values({
          commentId: input.commentId,
          authorName: input.authorName,
          authorEmail: input.authorEmail,
          content: input.content,
          isApproved: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        
        return { success: true };
      }),

    getReplies: publicProcedure
      .input(z.number())
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { blogCommentReplies } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return [];
        
        return db.select().from(blogCommentReplies)
          .where(eq(blogCommentReplies.commentId, input));
      }),

    deleteReply: protectedProcedure
      .input(z.number())
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") throw new Error("Unauthorized");
        const { getDb } = await import("./db");
        const { blogCommentReplies } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return { success: false };
        
        await db.delete(blogCommentReplies).where(eq(blogCommentReplies.id, input));
        
        return { success: true };
      }),

    addReaction: publicProcedure
      .input(z.object({
        commentId: z.number().optional(),
        replyId: z.number().optional(),
        reactionType: z.enum(["like", "love", "haha", "wow", "sad"]),
      }))
      .mutation(async ({ input }) => {
        const { getDb } = await import("./db");
        const { blogCommentReactions } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) return { success: false };
        
        await db.insert(blogCommentReactions).values({
          commentId: input.commentId || null,
          replyId: input.replyId || 0,
          reactionType: input.reactionType,
          createdAt: new Date(),
        } as any);
        
        return { success: true };
      }),

    getReactions: publicProcedure
      .input(z.object({
        commentId: z.number().optional(),
        replyId: z.number().optional(),
      }))
      .query(async ({ input }) => {
        const { getDb } = await import("./db");
        const { blogCommentReactions } = await import("../drizzle/schema");
        const { eq, and } = await import("drizzle-orm");
        const db = await getDb();
        if (!db) return {};
        
        const reactions = await db.select().from(blogCommentReactions);
        const filtered = reactions.filter(r => {
          if (input.commentId && r.commentId === input.commentId) return true;
          if (input.replyId && r.replyId === input.replyId) return true;
          return false;
        });
        
        const reactionCounts = {
          like: 0,
          love: 0,
          haha: 0,
          wow: 0,
          sad: 0,
        };
        
        filtered.forEach((reaction) => {
          if (reaction.reactionType in reactionCounts) {
            reactionCounts[reaction.reactionType as keyof typeof reactionCounts]++;
          }
        });
        
        return reactionCounts;
      }),
  }),

  upload: router({
    uploadImage: protectedProcedure
      .input(z.object({
        file: z.instanceof(Uint8Array),
        filename: z.string(),
      }))
      .mutation(async ({ input }) => {
        const { storagePut } = await import("../server/storage");
        const fileKey = `blog-images/${Date.now()}-${input.filename}`;
        const { url } = await storagePut(fileKey, Buffer.from(input.file), "image/jpeg");
        return { url };
      }),

    uploadAvatar: protectedProcedure
      .input(z.object({
        file: z.instanceof(Uint8Array),
        filename: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { storagePut } = await import("../server/storage");
        const { updateUser } = await import("./db");
        const fileKey = `avatars/${ctx.user.id}-${Date.now()}-${input.filename}`;
        const { url } = await storagePut(fileKey, Buffer.from(input.file), "image/jpeg");
        await updateUser(ctx.user.id, { avatarUrl: url });
        return { url };
      })
  }),

  settings: router({
    getSocialLinks: publicProcedure.query(async () => {
      return {
        facebook: "",
        instagram: "",
        twitter: "",
        youtube: "",
      };
    }),
  }),
});
export type AppRouter = typeof appRouter;
