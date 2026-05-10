import { useEffect, useState } from "react";
import { 
  collection, 
  setDoc, 
  doc, 
  query, 
  orderBy, 
  onSnapshot 
} from "firebase/firestore";
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from "firebase/auth";
import { db, auth } from "./lib/firebase";
import { InventoryItem } from "./types";
import { INITIAL_ITEMS } from "./data/initialItems";
import { InventoryDashboard } from "./components/InventoryDashboard";
import { Toaster } from "./components/ui/sonner";
import { toast } from "sonner";
import { handleFirestoreError, OperationType } from "./lib/errorHandling";
import { Button } from "./components/ui/button";
import { Package, LogIn, Loader2 } from "lucide-react";

export default function App() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setAuthLoading(false);
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (authLoading) return;

    const itemsCollection = collection(db, "items");
    const q = query(itemsCollection, orderBy("itemId", "asc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const itemsList = snapshot.docs.map(doc => ({
        ...doc.data() as InventoryItem
      }));
      setItems(itemsList);
      setLoading(false);

      if (itemsList.length === 0 && user) {
        seedInitialData();
      }
    }, (error) => {
      // Only handle error if we are supposed to be listing
      if (user) {
        handleFirestoreError(error, OperationType.LIST, "items");
      }
    });

    return () => unsubscribe();
  }, [authLoading, user]);

  const handleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      toast.success("Signed in successfully!");
    } catch (error) {
      toast.error("Failed to sign in.");
      console.error(error);
    }
  };

  const seedInitialData = async () => {
    toast.info("Seeding initial inventory data...");
    try {
      for (const item of INITIAL_ITEMS) {
        const fullItem: InventoryItem = {
          itemId: item.itemId!,
          name: item.name!,
          category: item.category || "Uncategorized",
          price: item.price || 0,
          stock: item.stock || 0,
          status: item.status || "In Stock",
          notes: item.notes || "",
          qrCodeData: `INV-${item.itemId}`,
          imageUrl: "",
          updatedAt: new Date().toISOString()
        };
        await setDoc(doc(db, "items", fullItem.itemId), fullItem);
      }
      toast.success("Initial data seeded successfully!");
    } catch (error) {
      toast.error("Failed to seed initial data.");
      console.error(error);
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-100">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-100 p-6">
        <div className="bg-white p-10 rounded-3xl shadow-2xl border border-slate-200 text-center space-y-8 max-w-md w-full">
          <div className="w-20 h-20 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-bold text-4xl mx-auto shadow-lg shadow-indigo-200">I</div>
          <div className="space-y-2">
            <h1 className="text-3xl font-black tracking-tight text-slate-900 uppercase">InvTrack <span className="text-indigo-600">Enterprise</span></h1>
            <p className="text-slate-500 font-medium">Secure biometric-ready inventory management system.</p>
          </div>
          <Button 
            onClick={handleSignIn} 
            className="w-full bg-slate-900 hover:bg-slate-800 h-14 rounded-xl text-lg font-bold flex items-center justify-center gap-3 shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <LogIn className="w-6 h-6" />
            Control Access
          </Button>
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-black">Authorized Personnel Only</p>
        </div>
      </div>
    );
  }

  if (loading && items.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-100">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Synchronizing Secure Stock...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 font-sans antialiased">
      <InventoryDashboard items={items} />
      <Toaster position="top-center" />
    </div>
  );
}
