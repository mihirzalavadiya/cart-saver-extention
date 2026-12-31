import { useState, useEffect, useCallback } from 'react';
import { useCartStore } from './store/useCartStore';
import {
  scrapeProductDetails,
  type ScrapedProduct,
} from './utils/scrapeProduct';
import { formatPrice, getStoreInfo } from './utils/storeInfo';
import {
  ShoppingBag,
  Plus,
  Trash2,
  ExternalLink,
  RefreshCw,
  Check,
  ImageOff,
} from 'lucide-react';

function ProductThumb({
  src,
  alt,
  sizeClass,
}: {
  src: string;
  alt: string;
  sizeClass: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div
      className={`${sizeClass} aspect-square shrink-0 rounded-xl bg-white border border-slate-200/80 p-1.5 flex items-center justify-center overflow-hidden`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          className="w-full h-full object-contain"
          loading="lazy"
        />
      ) : (
        <ImageOff className="w-5 h-5 text-slate-300" />
      )}
    </div>
  );
}

function StoreBadge({ url }: { url: string }) {
  const store = getStoreInfo(url);
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${store.badgeClass}`}
    >
      {store.name}
    </span>
  );
}

function App() {
  const [currentProduct, setCurrentProduct] = useState<ScrapedProduct | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const { items, addItem, removeItem } = useCartStore();

  const fetchProduct = useCallback(async () => {
    setLoading(true);
    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });

      if (!tab?.id || !tab.url || !/^https?:\/\//i.test(tab.url)) {
        setCurrentProduct(null);
        return;
      }

      const [result] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: scrapeProductDetails,
      });

      setCurrentProduct(result?.result ?? null);
    } catch {
      setCurrentProduct(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProduct();
  }, [fetchProduct]);

  const handleAddToCart = () => {
    if (currentProduct) {
      addItem({ id: crypto.randomUUID(), ...currentProduct });
    }
  };

  const isSaved = items.some((item) => item.url === currentProduct?.url);
  const hasValidProduct = Boolean(
    currentProduct &&
      (currentProduct.image ||
        (currentProduct.price && currentProduct.price !== '0.00'))
  );

  return (
    <div className="w-[380px] h-[580px] bg-slate-50 text-slate-800 flex flex-col font-sans overflow-hidden">
      {/* Header */}
      <header className="bg-white px-4 py-3 border-b border-slate-200/80 flex items-center justify-between shrink-0 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-2.5">
          <span className="bg-blue-600 text-white p-1.5 rounded-lg shadow-sm">
            <ShoppingBag className="w-4 h-4" />
          </span>
          <div>
            <h1 className="text-[15px] font-bold text-slate-900 leading-tight">
              Cart Saver
            </h1>
            <p className="text-[10px] text-slate-400 leading-tight">
              Universal wishlist
            </p>
          </div>
        </div>
        <button
          onClick={fetchProduct}
          disabled={loading}
          className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
          title="Refresh Page Data"
          aria-label="Refresh page data"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 custom-scrollbar">
        {/* Detected Product */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Detected Product
            </h2>
            {hasValidProduct && currentProduct && (
              <StoreBadge url={currentProduct.url} />
            )}
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 flex gap-3 items-center animate-pulse">
              <div className="w-20 h-20 rounded-xl bg-slate-100 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 bg-slate-100 rounded w-full" />
                <div className="h-3 bg-slate-100 rounded w-3/4" />
                <div className="h-4 bg-slate-200 rounded w-1/3" />
              </div>
            </div>
          ) : hasValidProduct && currentProduct ? (
            <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-slate-200/80">
              <div className="flex gap-3 items-center">
                <ProductThumb
                  src={currentProduct.image}
                  alt={currentProduct.title}
                  sizeClass="w-20 h-20"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <p className="text-[12.5px] font-semibold text-slate-800 line-clamp-2 leading-snug">
                    {currentProduct.title}
                  </p>
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <span className="text-[16px] font-bold text-slate-900">
                      {formatPrice(currentProduct.price)}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={handleAddToCart}
                disabled={isSaved}
                className={`w-full mt-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:cursor-default ${
                  isSaved
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-900 text-white hover:bg-blue-600 shadow-sm'
                }`}
              >
                {isSaved ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Saved in Collection
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    Save Product
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="bg-white text-center py-6 px-4 border border-dashed border-slate-300 rounded-2xl">
              <ShoppingBag className="w-6 h-6 text-slate-300 mx-auto mb-1.5" />
              <p className="text-xs font-medium text-slate-600">
                No product detected on this tab
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Open a product page on Amazon, Flipkart, or Myntra.
              </p>
            </div>
          )}
        </section>

        {/* Saved Collection */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Your Collection ({items.length})
            </h2>
          </div>

          {items.length === 0 ? (
            <div className="text-center py-8 px-4 rounded-2xl border border-dashed border-slate-200 bg-white/60">
              <p className="text-xs text-slate-400">
                Your saved items will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="group bg-white p-2.5 rounded-xl border border-slate-200/80 flex items-center gap-3 hover:border-blue-200 hover:shadow-sm transition-all"
                >
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center gap-3 min-w-0 cursor-pointer"
                  >
                    <ProductThumb
                      src={item.image}
                      alt={item.title}
                      sizeClass="w-16 h-16"
                    />

                    <div className="flex-1 min-w-0">
                      <p className="text-[12px] font-semibold text-slate-800 line-clamp-2 leading-snug group-hover:text-blue-600 transition-colors">
                        {item.title}
                      </p>

                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className="text-[13.5px] font-bold text-slate-900">
                          {formatPrice(item.price)}
                        </span>
                        <StoreBadge url={item.url} />
                        <ExternalLink className="w-3 h-3 text-slate-300 group-hover:text-blue-500 shrink-0" />
                      </div>
                    </div>
                  </a>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeItem(item.id);
                    }}
                    className="shrink-0 p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    title="Remove item"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default App;
