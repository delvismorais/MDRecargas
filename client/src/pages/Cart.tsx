import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCart } from "@/contexts/CartContext";
import { formatPrice } from "@/const";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Tag } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Cart() {
  const [, setLocation] = useLocation();
  const { items, removeItem, updateQuantity, totalAmount, clearCart } = useCart();

  const totalShippingCost = items.reduce((acc, item) => {
    return acc + (item.categoryType === "physical" ? (item.shippingCost || 0) * item.quantity : 0);
  }, 0);

  const hasPhysicalProduct = items.some((item) => item.categoryType === "physical");

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-950">
        <Header />
        <main className="flex-1 py-8 sm:py-16 bg-slate-950">
          <div className="container">
            <motion.div
              className="max-w-md mx-auto text-center py-12"
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center">
                <ShoppingBag className="h-12 w-12 text-slate-500" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold mb-3 text-white">Carrinho vazio</h1>
              <p className="text-sm sm:text-base text-slate-400 mb-8">
                Adicione produtos ao carrinho para continuar com a compra.
              </p>
              <Button size="lg" onClick={() => setLocation("/produtos")} className="gap-2">
                Ver Produtos
                <ArrowRight className="h-4 w-4" />
              </Button>
            </motion.div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-950">
      <Header />

      <main className="flex-1 py-6 sm:py-10 bg-slate-950">
        <div className="container">
          <motion.h1
            className="text-xl sm:text-2xl lg:text-3xl font-black mb-6 text-white uppercase tracking-wider"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
          >
            Carrinho de Compras
            <span className="ml-2 text-base font-normal text-slate-400">
              ({items.length} {items.length === 1 ? "item" : "itens"})
            </span>
          </motion.h1>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-3">
              <AnimatePresence initial={false}>
                {items.map((item, index) => (
                  <motion.div
                    key={item.cartItemId}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -32, transition: { duration: 0.25 } }}
                    transition={{ duration: 0.35, delay: index * 0.05 }}
                  >
                    <Card className="overflow-hidden bg-slate-900 border-slate-800 text-white hover:border-slate-700 hover:shadow-md transition-shadow duration-200">
                      <CardContent className="p-3 sm:p-5">
                        <div className="flex gap-3 sm:gap-4">
                          {item.productImage ? (
                            <img
                              src={item.productImage}
                              alt={item.productName}
                              className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-xl flex-shrink-0"
                            />
                          ) : (
                            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-slate-800 flex items-center justify-center flex-shrink-0">
                              <ShoppingBag className="h-8 w-8 text-slate-500" />
                            </div>
                          )}

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <div className="min-w-0">
                                <h3 className="font-semibold text-sm sm:text-base text-white truncate">
                                  {item.productName}
                                </h3>
                                {item.gameName && (
                                  <p className="text-xs text-slate-300 flex items-center gap-1 mt-0.5">
                                    <Tag className="h-3 w-3" />
                                    {item.gameName}
                                  </p>
                                )}
                              </div>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="text-slate-300 hover:text-red-400 h-7 w-7 flex-shrink-0 -mt-0.5"
                                onClick={() => removeItem(item.cartItemId)}
                                title="Remover item"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
                              {/* Quantity Controls */}
                              <div className="flex items-center gap-1.5 bg-slate-800 rounded-lg p-0.5">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7 rounded-md text-slate-200 hover:bg-slate-700 hover:text-white"
                                  onClick={() =>
                                    updateQuantity(item.cartItemId, item.quantity - 1)
                                  }
                                >
                                  <Minus className="h-3 w-3" />
                                </Button>
                                <Input
                                  type="number"
                                  min="1"
                                  value={item.quantity}
                                  onChange={(e) =>
                                    updateQuantity(
                                      item.cartItemId,
                                      parseInt(e.target.value) || 1
                                    )
                                  }
                                  className="w-10 text-center h-7 text-sm text-white border-0 bg-transparent p-0 focus-visible:ring-0"
                                />
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7 rounded-md text-slate-200 hover:bg-slate-700 hover:text-white"
                                  onClick={() =>
                                    updateQuantity(item.cartItemId, item.quantity + 1)
                                  }
                                >
                                  <Plus className="h-3 w-3" />
                                </Button>
                              </div>

                              {/* Price */}
                              <motion.p
                                key={item.productPrice * item.quantity}
                                className="font-bold text-sm sm:text-base text-primary"
                                initial={{ scale: 1.1 }}
                                animate={{ scale: 1 }}
                                transition={{ duration: 0.2 }}
                              >
                                {formatPrice(item.productPrice * item.quantity)}
                              </motion.p>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>

              <Button
                variant="outline"
                size="sm"
                className="w-full border-slate-600 bg-slate-900 text-slate-200 hover:text-red-400 hover:border-red-500/50 transition-colors"
                onClick={clearCart}
              >
                <Trash2 className="h-3.5 w-3.5 mr-2" />
                Limpar Carrinho
              </Button>
            </div>

            {/* Order Summary */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.15 }}
            >
              <Card className="lg:sticky lg:top-20 bg-slate-900 border-slate-800 text-white">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base sm:text-lg text-white">Resumo do Pedido</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    {items.map((item) => (
                      <div
                        key={item.cartItemId}
                        className="flex justify-between text-sm gap-2"
                      >
                        <span className="text-slate-300 truncate flex-1 min-w-0">
                          {item.productName}
                          {item.quantity > 1 && (
                            <span className="text-xs ml-1">×{item.quantity}</span>
                          )}
                        </span>
                        <span className="flex-shrink-0 font-medium">
                          {formatPrice(item.productPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-slate-700 pt-3 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-300">Subtotal</span>
                      <span className="font-medium">{formatPrice(totalAmount)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-300">Entrega</span>
                      <span
                        className={
                          hasPhysicalProduct && totalShippingCost > 0
                            ? "font-medium"
                            : "font-medium text-green-400"
                        }
                      >
                        {hasPhysicalProduct && totalShippingCost > 0
                          ? formatPrice(totalShippingCost)
                          : "Grátis"}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-slate-700 pt-3">
                    <div className="flex justify-between">
                      <span className="font-bold text-base sm:text-lg text-white">Total</span>
                      <motion.span
                        key={totalAmount + totalShippingCost}
                        className="font-bold text-base sm:text-lg text-primary"
                        initial={{ scale: 1.05 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: 0.2 }}
                      >
                        {formatPrice(totalAmount + totalShippingCost)}
                      </motion.span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex-col gap-2 pt-0">
                  <Button
                    size="lg"
                    className="w-full gap-2"
                    onClick={() => setLocation("/checkout")}
                  >
                    Finalizar Compra
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="w-full text-slate-300 hover:text-white hover:bg-slate-800"
                    onClick={() => setLocation("/produtos")}
                  >
                    Continuar Comprando
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
