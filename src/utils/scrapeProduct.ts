export interface ScrapedProduct {
  title: string;
  image: string;
  price: string;
  url: string;
}

/**
 * Self-contained function executed inside the active tab via
 * `chrome.scripting.executeScript`. Do NOT reference outer-scope variables
 * or imports inside this function because Chrome serializes it via `.toString()`.
 */
export function scrapeProductDetails(): ScrapedProduct {
  const cleanPrice = (text: string | null | undefined): string | null => {
    if (!text) return null;

    let numeric = text.trim().replace(/[\n\r]+/g, '').trim();

    // Handle doubled prices like "₹1,999₹1,999" on Amazon
    if (numeric.includes('₹')) {
      const part = numeric.split('₹').find((p) => /\d/.test(p));
      if (part) numeric = '₹' + part;
    }

    numeric = numeric.replace(/[^\d.₹]/g, '');
    if (!/\d/.test(numeric)) return null;

    if (!numeric.includes('₹')) {
      numeric = '₹' + numeric;
    }

    return numeric;
  };

  const scrapeAmazon = () => {
    const priceSelectors = [
      '.a-price .a-offscreen',
      '#corePriceDisplay_desktop_feature_div .a-offscreen',
      '#corePrice_desktop .a-offscreen',
      '#apex_desktop .a-offscreen',
      '.a-price-whole',
      '#priceblock_ourprice',
      '#priceblock_dealprice',
      'span[data-a-color="price"] span.a-offscreen',
    ];

    let price: string | null = null;
    for (const sel of priceSelectors) {
      const el = document.querySelector(sel);
      if (el?.textContent && /\d/.test(el.textContent)) {
        price = cleanPrice(el.textContent);
        if (price) break;
      }
    }

    const imgEl =
      document.querySelector('#landingImage') ||
      document.querySelector('#imgBlkFront') ||
      document.querySelector('.a-dynamic-image');
    const titleEl = document.querySelector('#productTitle');

    return {
      price,
      image: imgEl?.getAttribute('src') ?? null,
      title: titleEl?.textContent?.trim() ?? null,
    };
  };

  const scrapeFlipkart = () => {
    const priceSelectors = [
      '.Nx9bqj',
      '._30jeq3',
      '.CEmiEU .Nx9bqj',
      '.yRaY8j',
      'div[class*="price"]',
    ];

    let price: string | null = null;
    for (const sel of priceSelectors) {
      const el = document.querySelector(sel);
      if (el?.textContent && el.textContent.includes('₹')) {
        price = cleanPrice(el.textContent);
        if (price) break;
      }
    }

    let image: string | null =
      document
        .querySelector('meta[property="og:image"]')
        ?.getAttribute('content') ?? null;
    if (!image) {
      const imgEl =
        document.querySelector('img._396cs4') ||
        document.querySelector('img._2r_T1I');
      image = imgEl?.getAttribute('src') ?? null;
    }

    const titleEl =
      document.querySelector('.B_NuCI') || document.querySelector('.VU-ZEz');

    return {
      price,
      image,
      title: titleEl?.textContent?.trim() ?? null,
    };
  };

  const scrapeUniversal = () => {
    let price: string | null = null;
    let image: string | null = null;
    let title: string | null = null;

    const scripts = document.querySelectorAll(
      'script[type="application/ld+json"]'
    );
    for (const script of scripts) {
      try {
        const parsed = JSON.parse(script.textContent || '{}');
        const list = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed?.['@graph'])
            ? parsed['@graph']
            : [parsed];
        const product = list.find(
          (item: Record<string, unknown> | null) =>
            item && item['@type'] === 'Product'
        );

        if (product) {
          if (typeof product.name === 'string') title = product.name;
          image = Array.isArray(product.image)
            ? String(product.image[0] ?? '')
            : typeof product.image === 'string'
              ? product.image
              : null;

          const offer = Array.isArray(product.offers)
            ? product.offers[0]
            : product.offers;
          if (offer && typeof offer === 'object') {
            const rawPrice =
              (offer as Record<string, unknown>).price ??
              (offer as Record<string, unknown>).lowPrice;
            if (rawPrice !== undefined && rawPrice !== null) {
              price = cleanPrice(String(rawPrice));
            }
          }
        }
      } catch {
        // Ignore malformed JSON-LD blocks
      }
      if (price) break;
    }

    if (!price) {
      price = cleanPrice(
        document
          .querySelector('meta[property="product:price:amount"]')
          ?.getAttribute('content')
      );
    }
    if (!price) {
      price = cleanPrice(
        document
          .querySelector('meta[property="og:price:amount"]')
          ?.getAttribute('content')
      );
    }
    if (!image) {
      image =
        document
          .querySelector('meta[property="og:image"]')
          ?.getAttribute('content') ?? null;
    }
    if (!title) {
      title =
        document
          .querySelector('meta[property="og:title"]')
          ?.getAttribute('content') ?? null;
    }

    return { title, image, price };
  };

  const scrapeVisualFallback = (): string | null => {
    const allElements = document.querySelectorAll('div, span, p, h1, h2');
    let foundPrice: string | null = null;
    let maxFontSize = 0;

    allElements.forEach((el) => {
      const text = el.textContent?.trim() || '';
      if (text.includes('₹') && text.length < 20 && /\d/.test(text)) {
        const fontSize = parseFloat(window.getComputedStyle(el).fontSize);
        if (fontSize > maxFontSize) {
          maxFontSize = fontSize;
          foundPrice = cleanPrice(text);
        }
      }
    });

    return foundPrice;
  };

  const host = window.location.hostname;
  let data: {
    price: string | null;
    image: string | null;
    title: string | null;
  } = { price: null, image: null, title: null };

  if (host.includes('amazon')) data = scrapeAmazon();
  else if (host.includes('flipkart')) data = scrapeFlipkart();

  if (!data.price || data.price === '0.00') {
    const universal = scrapeUniversal();
    if (!data.price) data.price = universal.price;
    if (!data.image) data.image = universal.image;
    if (!data.title) data.title = universal.title;
  }

  if (!data.price || data.price === '0.00') {
    data.price = scrapeVisualFallback();
  }

  return {
    title: data.title || document.title || 'Product',
    image: data.image || '',
    price: data.price || '0.00',
    url: window.location.href,
  };
}
