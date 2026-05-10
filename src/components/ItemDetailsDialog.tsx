import * as React from "react";
import { useState, useRef } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import { Textarea } from "./ui/textarea";
import { InventoryItem } from "../types";
import { QRCodeCanvas } from "qrcode.react";
import { 
  Camera, 
  Sparkles, 
  Save, 
  Trash2, 
  QrCode as QrIcon, 
  Image as ImageIcon,
  Loader2,
  X
} from "lucide-react";
import { db } from "../lib/firebase";
import { doc, setDoc, deleteDoc, updateDoc } from "firebase/firestore";
import { toast } from "sonner";
import { generateItemImage, describeItem } from "../services/geminiService";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "./ui/select";

interface ItemDetailsDialogProps {
  item: InventoryItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ItemDetailsDialog({ item, isOpen, onClose }: ItemDetailsDialogProps) {
  const isNew = !item;
  const [formData, setFormData] = useState<Partial<InventoryItem>>(
    item || {
      itemId: "",
      name: "",
      category: "",
      price: 0,
      stock: 0,
      status: "In Stock",
      notes: "",
      imageUrl: "",
      qrCodeData: ""
    }
  );
  
  const [generatingImage, setGeneratingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = async () => {
    if (!formData.itemId || !formData.name) {
      toast.error("Item ID and Name are required");
      return;
    }

    setSaving(true);
    try {
      const finalData = {
        ...formData,
        qrCodeData: formData.qrCodeData || `INV-${formData.itemId}`,
        updatedAt: new Date().toISOString()
      };
      
      await setDoc(doc(db, "items", finalData.itemId!), finalData);
      toast.success(isNew ? "Item added" : "Item updated");
      onClose();
    } catch (error) {
      toast.error("Failed to save item");
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!item) return;
    if (!confirm("Are you sure you want to delete this item?")) return;

    setSaving(true);
    try {
      await deleteDoc(doc(db, "items", item.itemId));
      toast.success("Item deleted");
      onClose();
    } catch (error) {
      toast.error("Failed to delete item");
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  const handleAIPhoto = async () => {
    if (!formData.name) {
      toast.error("Please enter item name first");
      return;
    }
    setGeneratingImage(true);
    toast.info("AI is generating an image...");
    
    try {
      const imageUrl = await generateItemImage(formData.name);
      if (imageUrl) {
        setFormData(prev => ({ ...prev, imageUrl }));
        toast.success("Image generated!");
      } else {
        toast.error("Failed to generate image");
      }
    } catch (error) {
      console.error(error);
      toast.error("AI error occurred");
    } finally {
      setGeneratingImage(false);
    }
  };

  const handleAIDescription = async () => {
    if (!formData.name) return;
    toast.info("AI is describing item...");
    const description = await describeItem(formData.name);
    if (description) {
      setFormData(prev => ({ ...prev, notes: description }));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, imageUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto p-0 border border-slate-200 rounded-lg overflow-hidden shadow-2xl bg-white">
        <div className="relative">
          {/* Top Banner / Image Section */}
          <div className="h-56 bg-slate-50 relative group border-b border-slate-100">
            {formData.imageUrl ? (
              <img 
                src={formData.imageUrl} 
                className="w-full h-full object-cover" 
                alt="Item" 
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 gap-2">
                <ImageIcon className="w-10 h-10 opacity-50" />
                <p className="text-[10px] font-bold uppercase tracking-widest">Image Workspace</p>
              </div>
            )}
            
            <div className="absolute inset-0 bg-indigo-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 backdrop-blur-sm">
              <Button size="icon" variant="secondary" className="rounded-full bg-white text-indigo-600 hover:bg-white/90" onClick={() => fileInputRef.current?.click()}>
                <Camera className="w-5 h-5" />
              </Button>
              <Button size="icon" variant="secondary" className="rounded-full bg-white text-indigo-600 hover:bg-white/90" onClick={handleAIPhoto} disabled={generatingImage}>
                {generatingImage ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
              </Button>
              {formData.imageUrl && (
                <Button size="icon" variant="destructive" className="rounded-full bg-rose-500 text-white" onClick={() => setFormData(prev => ({ ...prev, imageUrl: "" }))}>
                  <X className="w-5 h-5" />
                </Button>
              )}
            </div>
            
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              capture="environment" 
              onChange={handleFileChange}
            />
          </div>

          <div className="p-8 space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-start gap-6 border-b border-slate-100 pb-6">
              <div className="flex-1 space-y-2 w-full">
                <Label htmlFor="name" className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Inventory Label</Label>
                <Input 
                  id="name"
                  value={formData.name}
                  onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                  placeholder="E.g. Paper A4 Box"
                  className="text-2xl font-bold border-none p-0 focus-visible:ring-0 h-auto bg-transparent text-slate-900"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="itemId" className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Control ID</Label>
                <div className="flex items-center gap-2">
                   <span className="font-mono text-slate-400">#</span>
                   <Input 
                    id="itemId"
                    value={formData.itemId}
                    onChange={e => setFormData(p => ({ ...p, itemId: e.target.value }))}
                    disabled={!isNew}
                    className="w-24 text-right bg-slate-50 border-slate-200 font-mono text-sm font-bold h-9"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Department / Category</Label>
                <Input 
                  value={formData.category}
                  onChange={e => setFormData(p => ({ ...p, category: e.target.value }))}
                  placeholder="Stationery, Art..."
                  className="bg-slate-50 border-slate-200 h-10"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Operational Status</Label>
                <Select 
                  value={formData.status} 
                  onValueChange={v => setFormData(p => ({ ...p, status: v }))}
                >
                  <SelectTrigger className="bg-slate-50 border-slate-200 h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="In Stock" className="text-emerald-600 font-bold">In Stock</SelectItem>
                    <SelectItem value="Out of Stock" className="text-rose-600 font-bold">Out of Stock</SelectItem>
                    <SelectItem value="Low Stock" className="text-amber-600 font-bold">Low Stock</SelectItem>
                    <SelectItem value="Damaged" className="text-slate-500 font-bold">Damaged</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Unit Price (IND)</Label>
                <Input 
                  type="number"
                  value={formData.price}
                  onChange={e => setFormData(p => ({ ...p, price: parseFloat(e.target.value) }))}
                  className="bg-slate-50 border-slate-200 h-10 font-bold"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Inbound Stock</Label>
                <Input 
                  type="number"
                  value={formData.stock}
                  onChange={e => setFormData(p => ({ ...p, stock: parseInt(e.target.value) }))}
                  className="bg-slate-50 border-slate-200 h-10 font-bold"
                />
              </div>
            </div>

            <div className="space-y-2 bg-slate-50/50 p-4 rounded-lg border border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <Label className="text-[10px] uppercase font-bold tracking-widest text-slate-400">System Logs / Notes</Label>
                <Button variant="ghost" size="sm" className="h-6 text-[9px] font-black uppercase tracking-widest hover:text-indigo-600" onClick={handleAIDescription}>
                  <Sparkles className="w-3 h-3 mr-1" /> AI Optimize
                </Button>
              </div>
              <Textarea 
                value={formData.notes}
                onChange={e => setFormData(p => ({ ...p, notes: e.target.value }))}
                className="min-h-[120px] resize-none bg-white border-slate-200 text-sm leading-relaxed"
                placeholder="Log maintenance, storage location, or AI optimized descriptions..."
              />
            </div>

            <div className="flex items-center gap-6 p-6 rounded-lg bg-indigo-900 text-white border border-indigo-950 shadow-inner">
              <div className="bg-white p-2 rounded shrink-0 shadow-xl">
                <QRCodeCanvas 
                  value={formData.qrCodeData || `INV-${formData.itemId || 'PENDING'}`} 
                  size={80} 
                  level="H" 
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[9px] uppercase font-black tracking-[0.2em] text-indigo-300">Identity QR Vector</Label>
                <p className="font-mono text-sm font-bold tracking-widest">{formData.qrCodeData || `INV-${formData.itemId || '...'}`}</p>
                <p className="text-[10px] text-indigo-200 leading-relaxed opacity-80">Encryption layer active. Scan to confirm physical stock presence.</p>
              </div>
            </div>

            <DialogFooter className="gap-3 sm:gap-4 mt-8 pt-6 border-t border-slate-100">
              {!isNew && (
                <Button variant="ghost" className="mr-auto text-rose-500 hover:text-rose-600 hover:bg-rose-50 font-bold text-[11px] uppercase tracking-wider" onClick={handleDelete} disabled={saving}>
                  <Trash2 className="w-4 h-4 mr-2" /> Delete Entry
                </Button>
              )}
              <Button variant="ghost" onClick={onClose} disabled={saving} className="text-slate-500 uppercase font-bold text-[11px] tracking-wider">Dismiss</Button>
              <Button onClick={handleSave} disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 px-10 h-11 text-[11px] uppercase font-black tracking-[0.1em] shadow-lg shadow-indigo-600/20">
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                <Save className="w-4 h-4 mr-2" /> {isNew ? "Finalize Creation" : "Sync Changes"}
              </Button>
            </DialogFooter>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
