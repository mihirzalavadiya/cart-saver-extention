console.log('Cart Saver: Ultimate Fix Active');

// --- HELPER: Safely Clean Price ---
const cleanPrice = (text: string | null | undefined) => {
  if (!text) return null;

  // Clean string: remove "Rs.", spaces, newlines, etc.
  let numeric = text
    .trim()
    .replace(/[\n\r]+/g, '')
    .trim();

  // Handle "₹1,999₹1,999" (Double Price issue on Amazon)
  if (numeric.includes('₹')) {
    const parts = numeric.split('₹');
    // Get the last valid part usually
    numeric = parts.find((p) => p.match(/\d/))
      ? '₹' + parts.find((p) => p.match(/\d/))
      : numeric;
  }

  // Remove everything except numbers, dots, and symbol
  numeric = numeric.replace(/[^\d.₹]/g, '');

  // Final check: Must contain digits
  if (!/\d/.test(numeric)) return null;

  // Ensure '₹' is there
  if (!numeric.includes('₹')) {
    numeric = '₹' + numeric;
  }

  return numeric;
};

// --- SITE SPECIFIC SCRAPERS ---

const scrapeAmazon = () => {
  // Amazon often hides price in multiple places. We check ALL of them.
  const priceSelectors = [
    '.a-price .a-offscreen', // Standard
    '#corePriceDisplay_desktop_feature_div .a-offscreen', // New Layout
    '#corePrice_desktop .a-offscreen',
    '#apex_desktop .a-offscreen',
    '.a-price-whole', // Visual price (no symbol usually)
    '#priceblock_ourprice',
    '#priceblock_dealprice',
    'span[data-a-color="price"] span.a-offscreen',
  ];

  let price = null;
  for (const sel of priceSelectors) {
    const el = document.querySelector(sel);
    if (el && el.textContent && /\d/.test(el.textContent)) {
      price = cleanPrice(el.textContent);
      if (price) break;
    }
  }

  // Image & Title
  const imgEl =
    document.querySelector('#landingImage') ||
    document.querySelector('#imgBlkFront') ||
    document.querySelector('.a-dynamic-image');
  const titleEl = document.querySelector('#productTitle');

  return {
    price,
    image: imgEl?.getAttribute('src'),
    title: titleEl?.textContent?.trim(),
  };
};

const scrapeFlipkart = () => {
  // Flipkart Selectors (Old & New)
  const priceSelectors = [
    '.Nx9bqj', // New 2024/25 Class
    '._30jeq3', // Old Class
    '.CEmiEU .Nx9bqj', // Sometimes inside this container
    '.yRaY8j', // Another variant
    'div[class*="price"]', // Partial match (Risky but useful fallback)
  ];

  let price = null;
  for (const sel of priceSelectors) {
    const el = document.querySelector(sel);
    if (el && el.textContent && el.textContent.includes('₹')) {
      price = cleanPrice(el.textContent);
      if (price) break; // Found it!
    }
  }

  // Image - Try OG tag first as it's cleaner
  let image = document
    .querySelector('meta[property="og:image"]')
    ?.getAttribute('content');
  if (!image) {
    const imgEl =
      document.querySelector('img._396cs4') ||
      document.querySelector('img._2r_T1I');
    image = imgEl?.getAttribute('src');
  }

  // Title
  const titleEl =
    document.querySelector('.B_NuCI') || document.querySelector('.VU-ZEz');

  return { price, image, title: titleEl?.textContent?.trim() };
};

// --- UNIVERSAL FALLBACK (JSON-LD + Metadata) ---
const scrapeUniversal = () => {
  let price = null;
  let image = null;
  let title = null;

  // 1. JSON-LD (Google Structured Data)
  const scripts = document.querySelectorAll(
    'script[type="application/ld+json"]'
  );
  for (const script of scripts) {
    try {
      const data = JSON.parse(script.textContent || '{}');

      // Check for Product Object
      const product = Array.isArray(data)
        ? data.find((i) => i['@type'] === 'Product')
        : data['@type'] === 'Product'
        ? data
        : null;

      if (product) {
        title = product.name;
        image = Array.isArray(product.image) ? product.image[0] : product.image;

        const offer = Array.isArray(product.offers)
          ? product.offers[0]
          : product.offers;
        if (offer) {
          price = cleanPrice(offer.price || offer.lowPrice?.toString());
        }
      }
    } catch (e) {}
    if (price) break;
  }

  // 2. Open Graph (Meta Tags)
  if (!price)
    price = cleanPrice(
      document
        .querySelector('meta[property="product:price:amount"]')
        ?.getAttribute('content')
    );
  if (!price)
    price = cleanPrice(
      document
        .querySelector('meta[property="og:price:amount"]')
        ?.getAttribute('content')
    );

  if (!image)
    image = document
      .querySelector('meta[property="og:image"]')
      ?.getAttribute('content');
  if (!title)
    title = document
      .querySelector('meta[property="og:title"]')
      ?.getAttribute('content');

  return { title, image, price };
};

// --- LAST RESORT: VISUAL SEARCH ---
// Pure page mein '₹' dhoondo aur check karo sabse bada text kaunsa hai (likely price hoga)
const scrapeVisualFallback = () => {
  const allElements = document.querySelectorAll('div, span, p, h1, h2');
  let foundPrice = null;
  let maxFontSize = 0;

  allElements.forEach((el) => {
    const text = el.textContent?.trim() || '';
    // Check if looks like price "₹ 1,200"
    if (text.includes('₹') && text.length < 20 && /\d/.test(text)) {
      const style = window.getComputedStyle(el);
      const fontSize = parseFloat(style.fontSize);
      if (fontSize > maxFontSize) {
        maxFontSize = fontSize;
        foundPrice = cleanPrice(text);
      }
    }
  });
  return foundPrice;
};

// --- MAIN CONTROLLER ---
const getDetails = () => {
  const url = window.location.hostname;
  let data: any = { price: null, image: null, title: null };

  // 1. Try Specific Logic
  if (url.includes('amazon')) data = scrapeAmazon();
  else if (url.includes('flipkart')) data = scrapeFlipkart();

  // 2. If Failed, Try Universal Logic (JSON-LD)
  if (!data.price || data.price === '0.00' || data.price === null) {
    const universal = scrapeUniversal();
    if (!data.price) data.price = universal.price;
    if (!data.image) data.image = universal.image;
    if (!data.title) data.title = universal.title;
  }

  // 3. If Still Failed, Try Visual Fallback (Last Resort)
  if (!data.price || data.price === '0.00') {
    data.price = scrapeVisualFallback();
  }

  return {
    title: data.title || document.title || 'Product',
    image: data.image || '',
    price: data.price || '0.00', // Still 0.00? Then truly failed.
    url: window.location.href,
  };
};

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request.action === 'GET_PRODUCT_DETAILS') {
    // 1 SECOND DELAY: Gives time for dynamic prices to load
    setTimeout(() => {
      const product = getDetails();
      console.log('Scraped Data:', product);
      sendResponse(product);
    }, 1000);
    return true;
  }
});
