import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export interface CartItem {
  cartItemId: string; // Identificador único para cada entrada no carrinho
  productId: number;
  variantId?: number;
  productName: string;
  productPrice: number;
  productImage?: string;
  gameName: string;
  quantity: number;
  categoryType?: 'digital' | 'physical';
  productSubtype?: 'physical' | 'digital_game' | 'digital_other';
  requiresPlayerId?: number;
  shippingCost?: number;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity" | "cartItemId">) => void;
  removeItem: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalAmount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem("cart");
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      
      // Filtra apenas itens válidos que possuem cartItemId (os novos)
      // Isso remove itens "fantasmas" de versões antigas do site que ficaram no localStorage
      return parsed.filter(item => item && item.productId && item.cartItemId);
    } catch (e) {
      console.error("Error parsing cart from localStorage", e);
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(items));
  }, [items]);

  const addItem = (item: Omit<CartItem, "quantity" | "cartItemId"> & { quantity?: number }) => {
    setItems((prev) => {
      const { quantity: itemQuantity = 1, ...itemData } = item;
      
      // Proteção extra: se o item já existe no carrinho (mesmo productId), 
      // mas o usuário está adicionando de novo, podemos querer atualizar a quantidade 
      // ou manter como itens separados. Para recargas, manter separado é melhor 
      // para permitir IDs de jogadores diferentes, mas vamos garantir que o ID seja único.
      
      const cartItemId = `${itemData.productId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      return [...prev, { ...itemData, cartItemId, quantity: itemQuantity }];
    });
  };

  const removeItem = (cartItemId: string) => {
    setItems((prev) => prev.filter((i) => i.cartItemId !== cartItemId));
  };

  const updateQuantity = (cartItemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(cartItemId);
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.cartItemId === cartItemId ? { ...i, quantity } : i
      )
    );
  };

  const clearCart = () => {
    setItems([]);
    localStorage.removeItem("cart");
  };

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = items.reduce(
    (sum, item) => sum + item.productPrice * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalItems,
        totalAmount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }
  return context;
}
