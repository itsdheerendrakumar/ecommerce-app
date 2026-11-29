import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserProfile } from '@/lib/client-api/auth/types';

export interface Review {
  id: string;
  userName: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Product {
  id: string;
  _id?: string;
  name: string;
  shortDescription?: string;
  description: string;
  price: number;
  originalPrice?: number;
  images: string[];
  rawImages?: any[];
  category: string;
  stock: number;
  rating?: number;
  reviews?: Review[];
  features?: string[];
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface AppState {
  // User Profile
  user: UserProfile | null;
  setUser: (user: UserProfile | null) => void;
  clearUser: () => void;

  // Cart & Wishlist state
  cart: { product: Product; quantity: number }[];
  wishlist: string[];
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // User Profile in Zustand
      user: null,
      setUser: (user) => set({ user }),
      clearUser: () => set({ user: null }),

      // Cart & Wishlist State
      cart: [],
      wishlist: [],

      addToCart: (product) => {
        set((state) => {
          const existing = state.cart.find(item => item.product.id === product.id);
          if (existing) {
            return { cart: state.cart.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item) };
          }
          return { cart: [...state.cart, { product, quantity: 1 }] };
        });
      },

      updateCartQuantity: (productId, quantity) => {
        set((state) => {
          if (quantity <= 0) return { cart: state.cart.filter(item => item.product.id !== productId) };
          return { cart: state.cart.map(item => item.product.id === productId ? { ...item, quantity } : item) };
        });
      },

      removeFromCart: (productId) => {
        set((state) => ({ cart: state.cart.filter(item => item.product.id !== productId) }));
      },

      clearCart: () => set({ cart: [] }),

      toggleWishlist: (productId) => {
        set((state) => ({
          wishlist: state.wishlist.includes(productId)
            ? state.wishlist.filter(id => id !== productId)
            : [...state.wishlist, productId]
        }));
      },
    }),
    {
      name: 'ecommerce-app-storage',
      partialize: (state) => ({
        cart: state.cart,
        wishlist: state.wishlist,
      }),
    }
  )
);
