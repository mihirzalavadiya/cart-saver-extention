import { useState, useEffect } from 'react';
import { useCartStore } from './store/useCartStore';
import {
  ShoppingBag,
  Plus,
  Trash2,
  ExternalLink,
  RefreshCw,
  Check,
} from 'lucide-react';

function App() {
  const [currentProduct, setCurrentProduct] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const { items, addItem, removeItem } = useCartStore();

  const fetchProduct = () => {
    setLoading(true);
    chrome.tabs.query(
      { active: true, currentWindow: true },
      (tabs: chrome.tabs.Tab[]) => {
        if (tabs[0]?.id) {
          chrome.tabs.sendMessage(
            tabs[0].id,
            { action: 'GET_PRODUCT_DETAILS' },
            (response: any) => {
              if (response) setCurrentProduct(response);
              setLoading(false);
            }
          );
        }
      }
    );
  };

  useEffect(() => {
    fetchProduct();
  }, []);

  const handleAddToCart = () => {
    if (currentProduct) {
      addItem({ id: crypto.randomUUID(), ...currentProduct });
    }
  };

  const isSaved = items.some((item) => item.url === currentProduct?.url);

  return (
    <div className="w-[360px] h-[580px] bg-[#FAFAFA] text-slate-800 flex flex-col font-sans">
      {/* --- HEADER --- */}
      <div className="bg-white px-5 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 z-50 shadow-sm">
        <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <span className="bg-blue-600 text-white p-1.5 rounded-lg">
            <ShoppingBag className="w-4 h-4" />
          </span>
          Cart Saver
        </h1>
        <button
          onClick={fetchProduct}
          className="p-2 hover:bg-slate-100 rounded-full transition-all"
          title="Refresh Page Data"
        >
          <RefreshCw
            className={`w-4 h-4 text-slate-500 ${
              loading ? 'animate-spin' : ''
            }`}
          />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar">
        {/* --- DETECTED PRODUCT CARD --- */}
        {currentProduct && currentProduct.image ? (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
            <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">
              Detected Product
            </h2>

            <div className="flex gap-4">
              {/* Image Box */}
              <div className="w-20 h-20 bg-white border border-slate-100 rounded-lg p-2 flex items-center justify-center flex-shrink-0">
                <img
                  src={currentProduct.image}
                  className="max-w-full max-h-full object-contain"
                  alt="Product"
                />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-800 line-clamp-2 leading-snug mb-1">
                  {currentProduct.title}
                </p>
                <p className="text-lg font-bold text-slate-900">
                  {currentProduct.price}
                </p>
              </div>
            </div>

            <button
              onClick={handleAddToCart}
              disabled={isSaved}
              className={`w-full mt-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                isSaved
                  ? 'bg-green-50 text-green-700'
                  : 'bg-slate-900 text-white hover:bg-blue-600 shadow-lg shadow-slate-200'
              }`}
            >
              {isSaved ? (
                <Check className="w-4 h-4" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              {isSaved ? 'Saved in Cart' : 'Add to Cart'}
            </button>
          </div>
        ) : (
          <div className="text-center py-8 border-2 border-dashed border-slate-200 rounded-xl">
            <p className="text-sm text-slate-400">No product found here</p>
          </div>
        )}

        {/* --- SAVED ITEMS LIST (LINKS ADDED) --- */}
        <div>
          <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">
            Your Collection ({items.length})
          </h2>

          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="group bg-white p-3 rounded-xl border border-slate-100 flex gap-3 hover:shadow-md transition-all relative"
              >
                {/* CLICKABLE AREA (Image + Text) */}
                {/* Maine yahan <a> tag lagaya hai jo item.url pe le jayega */}
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex gap-3 min-w-0 cursor-pointer"
                >
                  <div className="w-14 h-14 bg-slate-50 rounded-lg p-1 flex items-center justify-center border border-slate-100 flex-shrink-0">
                    <img
                      src={item.image}
                      className="max-w-full max-h-full object-contain mix-blend-multiply"
                      alt={item.title}
                    />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    {/* Hover karne pe title blue ho jayega */}
                    <p className="text-xs font-semibold text-slate-700 line-clamp-2 group-hover:text-blue-600 group-hover:underline underline-offset-2 transition-colors">
                      {item.title}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-sm font-bold text-slate-900">
                        {item.price}
                      </p>
                      <ExternalLink className="w-3 h-3 text-slate-300 group-hover:text-blue-400" />
                    </div>
                  </div>
                </a>

                {/* DELETE BUTTON (Iska click alag hai) */}
                <button
                  onClick={(e) => {
                    e.stopPropagation(); // Link open hone se rokega
                    removeItem(item.id);
                  }}
                  className="self-center p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  title="Remove Item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
