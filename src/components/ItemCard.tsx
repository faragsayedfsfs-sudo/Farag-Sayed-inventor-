import { InventoryItem } from "../types";
import { Badge } from "./ui/badge";
import { Card, CardContent } from "./ui/card";
import { Package, Hash, Tag, MoreVertical } from "lucide-react";
import { cn } from "../lib/utils";

interface ItemCardProps {
  item: InventoryItem;
  viewMode: "grid" | "list";
  onClick: () => void;
}

export function ItemCard({ item, viewMode, onClick }: ItemCardProps) {
  if (viewMode === "list") {
    return (
      <div 
        onClick={onClick}
        className="flex items-center gap-4 p-3 bg-card hover:bg-accent/50 rounded-xl border border-border/50 cursor-pointer transition-colors"
      >
        <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center overflow-hidden shrink-0">
          {item.imageUrl ? (
            <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
          ) : (
            <Package className="w-6 h-6 text-muted-foreground/50" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold truncate text-sm md:text-base">{item.name}</h3>
            <Badge variant="secondary" className="text-[10px] py-0 h-4">{item.itemId}</Badge>
          </div>
          <p className="text-xs text-muted-foreground truncate">{item.category}</p>
        </div>
        <div className="hidden sm:block text-right px-4">
          <p className="text-sm font-medium">Stock: {item.stock}</p>
          <p className="text-xs text-muted-foreground">{item.status}</p>
        </div>
        <Badge 
          className={cn(
            "ml-auto text-[10px]",
            item.status === "In Stock" ? "bg-green-500/10 text-green-600 hover:bg-green-500/20" : "bg-red-500/10 text-red-600 hover:bg-red-500/20"
          )}
        >
          {item.status}
        </Badge>
      </div>
    );
  }

  return (
    <Card 
      onClick={onClick}
      className="overflow-hidden group cursor-pointer border border-slate-200 bg-white hover:border-indigo-500 transition-all duration-300 shadow-sm rounded-lg"
    >
      <div className="aspect-square bg-slate-50 relative border-b border-slate-100">
        {item.imageUrl ? (
          <img 
            src={item.imageUrl} 
            alt={item.name} 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-10 h-10 text-slate-200" />
          </div>
        )}
        <div className="absolute top-2 left-2">
          <Badge className="bg-slate-900/80 backdrop-blur-md border-none text-[8px] font-mono h-4 rounded-sm tracking-widest uppercase">
            ID: {item.itemId}
          </Badge>
        </div>
        <div className="absolute top-2 right-2">
           <Badge 
            className={cn(
              "border-none text-[8px] font-bold h-4 rounded-sm tracking-widest uppercase",
              item.status === "In Stock" ? "bg-emerald-500/90" : "bg-rose-500/90"
            )}
          >
            {item.status}
          </Badge>
        </div>
      </div>
      <CardContent className="p-4 space-y-3">
        <h3 className="font-bold text-xs leading-tight line-clamp-2 min-h-[2rem] text-slate-800 uppercase tracking-tight">{item.name}</h3>
        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="text-[9px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-1">
            <Tag className="w-3 h-3" />
            {item.category}
          </span>
          <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-sm">
            QTY: {item.stock}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
