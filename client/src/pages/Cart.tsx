import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCart } from "@/contexts/CartContext";
import { formatPrice } from "@/const";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";

export default function Cart() {
  const [, setLocation] = useLocation();
  const { items, removeItem, updateQuantity, totalAmount, clearCart } = useCart();
  
  const totalShippingCost = items.reduce((acc, item) => {
    return acc + (item.categoryType === 'physical' ? (item.shippingCost || 0) * item.quantity : 0);
  }, 0);
  
  const hasPhysicalProduct = items.some(item => item.categoryType === 'physical');

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 py-8 sm:py-12">
          <div className="container px-4 sm:px-6">
            <div className="max-w-2xl mx-auto text-center py-8 sm:py-12">
              <ShoppingBag className="h-16 w-16 sm:h-24 sm:w-24 mx-auto text-muted-foreground mb-4 sm:mb-6" />
              <h1 className="text-2xl sm:text-3xl font-bold mb-3 sm:mb-4">Seu carrinho está vazio</h1>
              <p className="text-sm sm:text-base text-muted-foreground mb-6 sm:mb-8">
                Adicione produtos ao carrinho para continuar com a compra
              </p>
              <Button size="lg" onClick={() => setLocation("/produtos")}>
                Ver Produtos
              </Button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 py-6 sm:py-12">
        <div className="container px-4 sm:px-6">
          <h1 className="text-2xl sm:text-4xl font-bold mb-4 sm:mb-8">Carrinho de Compras</h1>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-3 sm:space-y-4">
              {items.map((item) => (
                <Card key={item.cartItemId}>
                  <CardContent className="p-3 sm:p-6">
                    <div className="flex gap-3 sm:gap-4">
                      {item.productImage && (
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          className="w-16 h-16 sm:w-24 sm:h-24 object-cover rounded flex-shrink-0"
                        />
                      )}
                      
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-sm sm:text-lg mb-0.5 sm:mb-1 truncate">{item.productName}</h3>
                        <p className="text-xs sm:text-sm text-muted-foreground mb-2 sm:mb-3">{item.gameName}</p>
                        
                        {/* Mobile: stack vertically */}
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
                          <div className="flex items-center gap-2">
                            <Button
                              size="icon"
                              variant="outline"
                              className="h-7 w-7 sm:h-8 sm:w-8"
                              onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                            >
                              <Minus className="h-3 w-3 sm:h-4 sm:w-4" />
                            </Button>
                            <Input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => updateQuantity(item.cartItemId, parseInt(e.target.value) || 1)}
                              className="w-14 sm:w-16 text-center h-7 sm:h-8 text-sm"
                            />
                            <Button
                              size="icon"
                              variant="outline"
                              className="h-7 w-7 sm:h-8 sm:w-8"
                              onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                            >
                              <Plus className="h-3 w-3 sm:h-4 sm:w-4" />
                            </Button>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4">
                            <p className="font-bold text-sm sm:text-lg">
                              {formatPrice(item.productPrice * item.quantity)}
                            </p>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="text-destructive hover:text-destructive h-7 w-7 sm:h-8 sm:w-8"
                              onClick={() => removeItem(item.cartItemId)}
                            >
                              <Trash2 className="h-4 w-4 sm:h-5 sm:w-5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

              <Button
                variant="outline"
                className="w-full"
                onClick={clearCart}
              >
                Limpar Carrinho
              </Button>
            </div>

            {/* Order Summary */}
            <div>
              <Card className="sticky top-20 sm:top-24">
                <CardHeader className="pb-2 sm:pb-4">
                  <CardTitle className="text-base sm:text-lg">Resumo do Pedido</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">{formatPrice(totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Taxa de entrega</span>
                    <span className={`font-medium ${hasPhysicalProduct && totalShippingCost > 0 ? '' : 'text-green-600'}`}>
                      {hasPhysicalProduct && totalShippingCost > 0 ? formatPrice(totalShippingCost) : 'Grátis'}
                    </span>
                  </div>
                  <div className="border-t pt-3 sm:pt-4">
                    <div className="flex justify-between">
                      <span className="font-bold text-base sm:text-lg">Total</span>
                      <span className="font-bold text-base sm:text-lg text-primary">
                        {formatPrice(totalAmount + totalShippingCost)}
                      </span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex-col gap-2">
                  <Button
                    size="lg"
                    className="w-full gap-2"
                    onClick={() => setLocation("/checkout")}
                  >
                    Finalizar Compra
                    <ArrowRight className="h-5 w-5" />
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full"
                    onClick={() => setLocation("/produtos")}
                  >
                    Continuar Comprando
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
