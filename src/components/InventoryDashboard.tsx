import { useState, useMemo } from "react";
import { 
  Search, 
  Plus, 
  Filter, 
  Download, 
  Scan, 
  Package, 
  LayoutGrid, 
  List as ListIcon,
  QrCode as QrIcon,
  Image as ImageIcon
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { cn } from "../lib/utils";
import { QRCodeCanvas } from "qrcode.react";
import { InventoryItem } from "../types";
import { ItemCard } from "./ItemCard";
import { ItemDetailsDialog } from "./ItemDetailsDialog";
import { Badge } from "./ui/badge";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "./ui/select";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";

interface InventoryDashboardProps {
  items: InventoryItem[];
}

import { QRScannerDialog } from "./QRScannerDialog";

export function InventoryDashboard({ items }: InventoryDashboardProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(items.map(i => i.category)));
    return ["all", ...cats];
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase()) || 
                            item.itemId.includes(search) ||
                            item.category.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = categoryFilter === "all" || item.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [items, search, categoryFilter]);

  const handleScanSuccess = (decodedText: string) => {
    setIsScannerOpen(false);
    setSearch(decodedText);
    // Find item by ID or QR code data
    const foundItem = items.find(i => i.itemId === decodedText || i.qrCodeData === decodedText);
    if (foundItem) {
      setSelectedItem(foundItem);
      toast.success(`Item identified: ${foundItem.name}`);
    } else {
      toast.info(`Filtering list for: ${decodedText}`);
    }
  };

  const handleExportCSV = () => {
    const headers = ["ID", "Name", "Category", "Price", "Stock", "Status", "Notes", "QR Code"];
    const csvContent = [
      headers.join(","),
      ...items.map(item => [
        item.itemId,
        `"${item.name}"`,
        `"${item.category}"`,
        item.price,
        item.stock,
        item.status,
        `"${item.notes}"`,
        item.qrCodeData
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "inventory_export.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV exported successfully");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 md:py-10 space-y-8">
      {/* Top Navigation Bar */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0 sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-sm flex items-center justify-center text-white font-bold">I</div>
          <h1 className="text-xl font-bold tracking-tight uppercase text-indigo-900 hidden sm:block">InvTrack Pro</h1>
          <h1 className="text-xl font-bold tracking-tight uppercase text-indigo-900 sm:hidden">ITP</h1>
        </div>
        <div className="flex items-center gap-4 flex-1 justify-end max-w-2xl px-4">
          <div className="relative flex items-center w-full max-w-sm">
            <Search className="absolute left-3 w-4 h-4 text-slate-400" />
            <Input 
              type="text" 
              placeholder="Search inventory..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 pr-10 py-2 bg-slate-50 border border-slate-200 rounded text-sm w-full focus:outline-none focus:ring-1 focus:ring-indigo-500 h-10"
            />
            <Button 
              variant="ghost" 
              size="icon" 
              className="absolute right-0 h-10 w-10 text-indigo-600 hover:text-indigo-700 hover:bg-transparent"
              onClick={() => setIsScannerOpen(true)}
            >
              <Scan className="w-4 h-4" />
            </Button>
          </div>
          <Button onClick={handleExportCSV} className="hidden md:flex items-center gap-2 bg-emerald-600 text-white px-4 h-10 rounded text-sm font-semibold hover:bg-emerald-700 transition-colors border-none shadow-none">
            <Download className="w-4 h-4" />
            Export Sheets
          </Button>
          <Button onClick={() => setIsAddingNew(true)} className="bg-indigo-600 hover:bg-indigo-700 h-10 rounded text-sm font-semibold shadow-none border-none">
            <Plus className="w-4 h-4 mr-1" />
            <span className="hidden sm:inline">Add New</span>
          </Button>
        </div>
      </header>

      {/* Main Layout */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden p-4 md:p-6 gap-6 h-[calc(100vh-80px)]">
        
        {/* Left Column: Inventory Grid */}
        <section className="flex-[2] bg-white rounded-lg border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <h2 className="font-bold text-slate-700 flex items-center gap-2">
              Active Inventory 
              <Badge variant="secondary" className="bg-slate-200 text-slate-600 font-normal px-2 py-0">
                {filteredItems.length} Items
              </Badge>
            </h2>
            <div className="flex gap-2">
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[140px] h-8 bg-white border-slate-200 text-xs">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(cat => (
                    <SelectItem key={cat} value={cat} className="capitalize text-xs">
                      {cat === "all" ? "All Categories" : cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex border border-slate-200 rounded overflow-hidden">
                <Button 
                  variant={viewMode === "grid" ? "secondary" : "ghost"} 
                  size="icon" 
                  onClick={() => setViewMode("grid")}
                  className="rounded-none w-8 h-8"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </Button>
                <Button 
                  variant={viewMode === "list" ? "secondary" : "ghost"} 
                  size="icon" 
                  onClick={() => setViewMode("list")}
                  className="rounded-none w-8 h-8"
                >
                  <ListIcon className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </div>

          <div className="overflow-auto flex-1 h-full">
            {filteredItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-12 gap-2">
                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center">
                  <Search className="w-6 h-6 text-slate-400" />
                </div>
                <h3 className="font-bold text-slate-900">No results</h3>
                <p className="text-sm text-slate-500">Try adjusting your filters or search term.</p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 font-bold sticky top-0 z-10">
                  <tr>
                    <th className="px-6 py-3 border-b border-slate-200">Code/QR</th>
                    <th className="px-6 py-3 border-b border-slate-200">Item Name</th>
                    <th className="px-6 py-3 border-b border-slate-200">Category</th>
                    <th className="px-6 py-3 border-b border-slate-200">Stock Status</th>
                  </tr>
                </thead>
                <tbody className="text-sm divide-y divide-slate-100">
                  <AnimatePresence mode="popLayout">
                    {filteredItems.map((item) => (
                      <motion.tr
                        layout
                        key={item.itemId}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setSelectedItem(item)}
                        className={cn(
                          "hover:bg-indigo-50/30 transition-colors cursor-pointer group",
                          selectedItem?.itemId === item.itemId ? "bg-indigo-50/50 border-l-4 border-indigo-500" : "border-l-4 border-transparent"
                        )}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-slate-100 border border-slate-200 p-1 flex items-center justify-center shrink-0">
                              {item.imageUrl ? (
                                <img src={item.imageUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              ) : (
                                <QrIcon className="w-4 h-4 text-slate-400" />
                              )}
                            </div>
                            <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">ID: {item.itemId}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 font-medium text-slate-900">{item.name}</td>
                        <td className="px-6 py-4">
                          <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-[10px] font-bold uppercase tracking-wide">
                            {item.category}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1.5 min-w-[120px]">
                            <div className="flex justify-between text-[10px] font-bold text-slate-600">
                              <span>{item.stock} Units</span>
                              <span className={cn(
                                item.status === "In Stock" ? "text-emerald-600" : "text-amber-600"
                              )}>{item.status}</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div 
                                className={cn(
                                  "h-full transition-all duration-500",
                                  item.status === "In Stock" ? "bg-indigo-500" : "bg-amber-500"
                                )}
                                style={{ width: `${Math.min((item.stock / 100) * 100, 100)}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* Right Column: Focus Detail & Actions */}
        <section className="flex-1 flex flex-col gap-6 overflow-auto no-scrollbar pb-6">
          
          {/* Mobile Preview Interface Card */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6 flex flex-col gap-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="text-xs uppercase font-bold tracking-wider text-slate-400">Item Preview</h3>
              <span className={cn(
                "w-2.5 h-2.5 rounded-full",
                selectedItem ? "bg-emerald-500 animate-pulse" : "bg-slate-300"
              )}></span>
            </div>
            
            {selectedItem ? (
              <div className="aspect-[9/16] max-h-[460px] bg-slate-900 rounded-[2rem] self-center w-full max-w-[240px] border-8 border-slate-800 relative overflow-hidden shadow-2xl">
                <div className="h-5 w-20 bg-slate-800 absolute top-0 left-1/2 -translate-x-1/2 rounded-b-xl z-20"></div>
                <div className="absolute inset-0 flex flex-col text-white">
                  <div className="h-40 bg-slate-800 overflow-hidden relative">
                    {selectedItem.imageUrl ? (
                      <img src={selectedItem.imageUrl} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-slate-800 border border-dashed border-slate-700 m-2 rounded-lg">
                        <ImageIcon className="w-8 h-8 opacity-20" />
                      </div>
                    )}
                  </div>
                  <div className="p-4 space-y-4 pt-6 bg-slate-900 flex-1">
                    <div className="space-y-1">
                      <h4 className="text-lg font-bold truncate tracking-tight">{selectedItem.name}</h4>
                      <div className="flex gap-1.5">
                        <Badge className="bg-indigo-600 hover:bg-indigo-600 text-[8px] h-4 rounded-sm border-none uppercase tracking-widest">{selectedItem.category}</Badge>
                        <Badge className="bg-slate-700 text-[8px] h-4 rounded-sm border-none uppercase tracking-widest">ID: {selectedItem.itemId}</Badge>
                      </div>
                    </div>
                    
                    <div className="bg-white/5 rounded-lg p-3 space-y-2 border border-white/5">
                       <div className="flex justify-between items-center">
                          <span className="text-[10px] text-slate-400 uppercase font-bold">In Stock</span>
                          <span className="text-sm font-bold">{selectedItem.stock}</span>
                       </div>
                       <Button size="sm" className="w-full bg-indigo-600 hover:bg-indigo-700 h-8 text-[10px] font-bold tracking-widest uppercase">
                         Update Claim
                       </Button>
                    </div>

                    <div className="mt-4 border-t border-slate-800 pt-6">
                      <div className="bg-white w-28 h-28 mx-auto rounded-xl p-3 flex items-center justify-center">
                        <QRCodeCanvas value={selectedItem.qrCodeData} size={100} level="H" />
                      </div>
                      <p className="text-[9px] mt-3 text-center text-slate-400 font-mono tracking-widest uppercase">
                        QR System Registered
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="aspect-[9/16] max-h-[460px] bg-slate-50 rounded-[2rem] self-center w-full max-w-[240px] border-8 border-slate-200 border-dashed flex flex-col items-center justify-center p-8 text-center gap-3">
                 <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-300">
                    <Package className="w-6 h-6" />
                 </div>
                 <p className="text-xs text-slate-400 font-medium">Select an item to see its mobile claim view</p>
              </div>
            )}
            
            {selectedItem && (
              <Button 
                variant="outline" 
                onClick={() => setSelectedItem(selectedItem)} 
                className="w-full mt-2 h-10 border-slate-200 text-slate-600 font-bold tracking-wide uppercase text-[10px]"
              >
                View Full Details
              </Button>
            )}
          </div>

          {/* Quick Actions Panel */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6 flex flex-col gap-4">
            <h3 className="text-xs uppercase font-bold tracking-widest text-slate-400 border-b border-slate-100 pb-2">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: Plus, label: "Add Item", color: "text-indigo-600", bg: "bg-indigo-100", action: () => setIsAddingNew(true) },
                { icon: Scan, label: "QR Scanner", color: "text-blue-600", bg: "bg-blue-100", action: () => setIsScannerOpen(true) },
                { icon: Download, label: "Export CSV", color: "text-emerald-600", bg: "bg-emerald-100", action: handleExportCSV },
                { icon: Filter, label: "All Stats", color: "text-amber-600", bg: "bg-amber-100", action: () => toast.info("Generating report...") }
              ].map((act, i) => (
                <button 
                  key={i}
                  onClick={act.action}
                  className="flex flex-col items-center justify-center gap-2 p-4 bg-slate-50 rounded border border-slate-100 hover:bg-slate-100 transition-all hover:shadow-sm"
                >
                  <div className={cn("w-10 h-10 rounded-full flex items-center justify-center transition-transform hover:scale-110", act.bg, act.color)}>
                    <act.icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-tight text-slate-600">{act.label}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer Status Bar */}
      <footer className="h-8 bg-slate-800 text-slate-400 text-[10px] uppercase font-bold tracking-widest flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-6">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span> 
            Cloud Database Sync
          </span>
          <span className="hidden sm:inline">Version: 2.0.4-PRO</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="font-mono text-slate-500">Last Op: {new Date().toLocaleTimeString()}</span>
        </div>
      </footer>

      {/* Dialogs */}
      <QRScannerDialog 
        isOpen={isScannerOpen} 
        onClose={() => setIsScannerOpen(false)} 
        onScan={handleScanSuccess} 
      />
      {(selectedItem || isAddingNew) && (
        <ItemDetailsDialog 
          item={selectedItem} 
          isOpen={true} 
          onClose={() => {
            setSelectedItem(null);
            setIsAddingNew(false);
          }} 
        />
      )}
    </div>
  );
}
