import brands from './brands.js';

export const DEVICE_TYPES = [
  'Mobile Phone',
  'iPad',
  'Tablet',
  'Laptop',
  'Macbook',
  'Smartwatch',
  'Gaming Console',
  'PC/Computer',
  'Other',
];

// Map device types to relevant brands & models (used alongside live /api/devices)
export const DEVICE_CATALOG_BY_TYPE = {
  'Mobile Phone': [
    { brand: 'Apple', models: ['iPhone 17', 'iPhone 16 Pro Max', 'iPhone 16', 'iPhone 15 Pro', 'iPhone 15', 'iPhone 14', 'iPhone 13', 'iPhone 12', 'iPhone 11', 'iPhone SE (2022)', 'Older iPhone'] },
    { brand: 'Samsung', models: ['Galaxy S24 Ultra', 'Galaxy S24', 'Galaxy S23', 'Galaxy S22', 'Galaxy A54', 'Galaxy Z Fold', 'Galaxy Z Flip', 'Older Samsung'] },
    { brand: 'Google Pixel', models: ['Pixel 9', 'Pixel 8', 'Pixel 7', 'Pixel 6', 'Older Pixel'] },
    { brand: 'Huawei', models: ['P60', 'P50', 'Mate 50', 'Nova Series', 'Older Huawei'] },
    { brand: 'Xiaomi', models: ['Xiaomi 14', 'Xiaomi 13', 'Redmi Note Series', 'Poco Series', 'Older Xiaomi'] },
    { brand: 'OnePlus', models: ['OnePlus 12', 'OnePlus 11', 'OnePlus Nord Series', 'Older OnePlus'] },
    { brand: 'Oppo', models: ['Find X Series', 'Reno Series', 'A Series', 'Older Oppo'] },
    { brand: 'Other Android', models: ['Sony Xperia', 'Motorola', 'Nokia', 'Other Android'] },
  ],
  iPad: [
    { brand: 'Apple', models: ['iPad Pro 12.9"', 'iPad Pro 11"', 'iPad Air', 'iPad (10th Gen)', 'iPad Mini', 'Older iPad'] },
  ],
  Tablet: [
    { brand: 'Samsung', models: ['Galaxy Tab S9', 'Galaxy Tab S8', 'Galaxy Tab A9', 'Older Galaxy Tab'] },
    { brand: 'Apple', models: ['iPad Pro 12.9"', 'iPad Air', 'iPad Mini'] },
    { brand: 'Other', models: ['Lenovo Tab', 'Amazon Fire', 'Other Tablet'] },
  ],
  Laptop: [
    { brand: 'Apple', models: ['MacBook Pro 14"', 'MacBook Pro 16"', 'MacBook Air M2', 'MacBook Air M1', 'Older MacBook'] },
    { brand: 'Dell', models: ['XPS 13', 'XPS 15', 'Inspiron', 'Latitude'] },
    { brand: 'HP', models: ['Pavilion', 'Envy', 'Spectre', 'EliteBook'] },
    { brand: 'Lenovo', models: ['ThinkPad', 'IdeaPad', 'Yoga'] },
    { brand: 'Other', models: ['Asus', 'Acer', 'Microsoft Surface', 'Other Laptop'] },
  ],
  Macbook: [
    { brand: 'Apple', models: ['MacBook Pro 14"', 'MacBook Pro 16"', 'MacBook Air M3', 'MacBook Air M2', 'MacBook Air M1', 'Older MacBook'] },
  ],
  Smartwatch: [
    { brand: 'Apple', models: ['Apple Watch Ultra 2', 'Apple Watch Series 9', 'Apple Watch Series 8', 'Apple Watch SE'] },
    { brand: 'Samsung', models: ['Galaxy Watch 6', 'Galaxy Watch 5', 'Galaxy Watch 4'] },
    { brand: 'Other', models: ['Garmin', 'Fitbit', 'Other Smartwatch'] },
  ],
  'Gaming Console': [
    { brand: 'Sony', models: ['PS5', 'PS5 Slim', 'PS4 Pro', 'PS4'] },
    { brand: 'Microsoft', models: ['Xbox Series X', 'Xbox Series S', 'Xbox One'] },
    { brand: 'Nintendo', models: ['Nintendo Switch OLED', 'Nintendo Switch', 'Nintendo Switch Lite'] },
  ],
  'PC/Computer': [
    { brand: 'Apple', models: ['iMac', 'Mac Mini', 'Mac Studio'] },
    { brand: 'Other', models: ['Custom Desktop PC', 'HP Desktop', 'Dell Desktop', 'Other PC'] },
  ],
  Other: [
    { brand: 'Other', models: ['Other device'] },
  ],
};

/**
 * Merges static catalog with live /api/devices for a given device type.
 */
export function getBrandsForDeviceType(deviceType, liveDevices = []) {
  const baseList = DEVICE_CATALOG_BY_TYPE[deviceType] || [];
  const map = new Map();

  baseList.forEach((entry) => {
    map.set(entry.brand, new Set(entry.models));
  });

  liveDevices
    .filter((d) => !deviceType || d.category === deviceType || (deviceType === 'Gaming Console' && d.category === 'Console'))
    .forEach((d) => {
      if (!map.has(d.brand)) map.set(d.brand, new Set());
      map.get(d.brand).add(d.name);
    });

  // Fallback if deviceType not matched
  if (map.size === 0) {
    brands.forEach((b) => {
      map.set(b.name, new Set(b.models));
    });
  }

  return Array.from(map.entries()).map(([brand, modelsSet]) => ({
    brand,
    models: [...Array.from(modelsSet), 'Model not listed', 'Other or not sure'],
  }));
}

export function getAllCatalogDevices(liveDevices = []) {
  const items = [];
  const seen = new Set();

  liveDevices.forEach((d) => {
    const key = `${d.brand}::${d.name}`.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      items.push({
        id: d.id,
        name: d.name,
        brand: d.brand,
        category: d.category,
        repairPrices: d.repairPrices || {},
      });
    }
  });

  Object.entries(DEVICE_CATALOG_BY_TYPE).forEach(([category, list]) => {
    list.forEach(({ brand, models }) => {
      models.forEach((name) => {
        const key = `${brand}::${name}`.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          items.push({ name, brand, category, repairPrices: {} });
        }
      });
    });
  });

  return items;
}
