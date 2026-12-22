import { createContext, useContext, useState, useEffect, useRef } from "react";

const CartContext = createContext();

// 🔥 KANUNI KUU: original_price ndiyo bei ya punguzo (kama ipo > 0)
// price ni bei ya kawaida/awali. Kama original_price ni 0, tumia price.
const getEffectivePrice = (item) => {
  const discountPrice = parseFloat(item.original_price) || 0;
  const normalPrice = parseFloat(item.price) || 0;
  return discountPrice > 0 ? discountPrice : normalPrice;
};

// 🔥 Rekebisha item ili price iwe bei ya kuuza, original_price iwe bei ya awali kwa display
const normalizeCartItem = (item) => {
  const discountPrice = parseFloat(item.original_price) || 0;
  const normalPrice = parseFloat(item.price) || 0;

  return {
    ...item,
    price: discountPrice > 0 ? discountPrice : normalPrice, // bei ya kuuza
    original_price: discountPrice > 0 ? normalPrice : 0,    // bei ya awali (kwa display)
  };
};

export const CartProvider = ({ children }) => {
  const cartRef = useRef([]);

  const [cartItems, setCartItems] = useState(() => {
    const savedCart = localStorage.getItem("alibaba_cart");
    const initialData = savedCart ? JSON.parse(savedCart) : [];
    cartRef.current = initialData;
    return initialData;
  });

  useEffect(() => {
    localStorage.setItem("alibaba_cart", JSON.stringify(cartItems));
    cartRef.current = cartItems;
    console.log("💾 Cart saved to localStorage:", cartItems);
  }, [cartItems]);

  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'alibaba_cart' && e.newValue !== null) {
        const newCart = e.newValue ? JSON.parse(e.newValue) : [];
        if (JSON.stringify(newCart) !== JSON.stringify(cartRef.current)) {
          cartRef.current = newCart;
          setCartItems(newCart);
          console.log("🔄 Cart updated from another tab:", newCart);
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // 🔥 Normalize cart yote mara moja inapopakiwa (hata zile za zamani)
  useEffect(() => {
    setCartItems(prevItems => {
      let changed = false;
      const fixed = prevItems.map(item => {
        const normalized = normalizeCartItem(item);
        if (normalized.price !== item.price || normalized.original_price !== item.original_price) {
          changed = true;
        }
        return normalized;
      });
      if (changed) console.log("🔧 Cart prices normalized");
      return changed ? fixed : prevItems;
    });
  }, []);

  const addToCart = (newItem) => {
    console.log("🛒 addToCart called:", newItem);

    const uniqueId = `${newItem.id}-${newItem.variant_id || 'novar'}-${newItem.selected_color || 'nocolor'}-${newItem.selected_size || 'nosize'}`;

    const discountPrice = parseFloat(newItem.original_price) || 0;
    const normalPrice = parseFloat(newItem.price) || 0;

    const normalizedItem = {
      ...newItem,
      price: discountPrice > 0 ? discountPrice : normalPrice,
      original_price: discountPrice > 0 ? normalPrice : 0,
      uniqueCartId: uniqueId,
    };

    setCartItems((prev) => {
      const existingIndex = prev.findIndex(item => item.uniqueCartId === uniqueId);
      if (existingIndex !== -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + newItem.quantity,
          price: normalizedItem.price,
          original_price: normalizedItem.original_price,
        };
        console.log("✅ Updated existing item:", updated[existingIndex]);
        return updated;
      } else {
        console.log("✅ Added new item:", normalizedItem);
        return [...prev, normalizedItem];
      }
    });
  };

  useEffect(() => {
    const handleCartUpdate = (e) => {
      const newCart = e.detail;
      if (newCart) {
        console.log("🔄 Cart updated via CustomEvent!");
        const normalizedCart = newCart.map(item => normalizeCartItem(item));
        setCartItems(normalizedCart);
        cartRef.current = normalizedCart;
      }
    };
    window.addEventListener('cartUpdated', handleCartUpdate);
    return () => window.removeEventListener('cartUpdated', handleCartUpdate);
  }, []);

  const updateQuantity = (uniqueCartId, newQuantity) => {
    if (!uniqueCartId) {
      console.error("❌ updateQuantity: uniqueCartId is missing!");
      return;
    }
    setCartItems((prev) => {
      const itemExists = prev.some(item => item.uniqueCartId === uniqueCartId);
      if (!itemExists) {
        console.error("❌ Item not found with uniqueCartId:", uniqueCartId);
        return prev;
      }
      const updated = prev.map((item) => {
        if (item.uniqueCartId === uniqueCartId) {
          const maxStock = item.stock_quantity > 0 ? item.stock_quantity : Number.MAX_SAFE_INTEGER;
          const safeQuantity = Math.min(Math.max(1, newQuantity), maxStock);
          if (maxStock !== Number.MAX_SAFE_INTEGER && safeQuantity >= maxStock) {
            console.log("⚠️ Umeifikia kikomo cha stock:", maxStock);
          }
          return { ...item, quantity: safeQuantity };
        }
        return item;
      });
      return updated;
    });
  };

  const removeFromCart = (uniqueCartId) => {
    if (!uniqueCartId) {
      console.error("❌ removeFromCart: uniqueCartId is missing!");
      return;
    }
    setCartItems(prev => {
      const newCart = prev.filter(item => item.uniqueCartId !== uniqueCartId);
      if (newCart.length === prev.length) {
        console.warn("⚠️ Item not found with uniqueCartId:", uniqueCartId);
      } else {
        console.log(`✅ Removed item (${prev.length - newCart.length} item removed)`);
      }
      return newCart;
    });
  };

  const clearCart = () => {
    setCartItems([]);
    cartRef.current = [];
    localStorage.removeItem("alibaba_cart");
  };

  const getCartTotal = () => {
    return cartItems.reduce((total, item) => total + (getEffectivePrice(item) * item.quantity), 0);
  };

  const getCartCount = () => {
    return cartItems.reduce((count, item) => count + item.quantity, 0);
  };

  return (
    <CartContext.Provider value={{
      cartItems,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      getCartTotal,
      getCartCount
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    console.error("❌ useCart must be used within a CartProvider");
  }
  return context;
};