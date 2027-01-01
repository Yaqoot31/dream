import type { CategoryKey, GeoLocation, ListingMode, ListingRecord, PriceUnit } from './types.ts';

interface CategoryBlueprint {
  category: CategoryKey;
  image: string;
  storeNames: string[];
  subcategories: string[];
  adjectives: string[];
  nouns: string[];
  modes: ListingMode[];
  priceUnit: PriceUnit;
  minPrice: number;
  maxPrice: number;
  depositRatio: number;
  microRental: boolean;
  tryBeforeBuy: boolean;
  count: number;
}

const INTERNATIONAL_HUBS: GeoLocation[] = [
  { country: 'Pakistan', countryCode: 'PK', region: 'Sindh', city: 'Karachi', district: 'Clifton Block 4', lat: 24.8138, lng: 67.0300, approximateOnly: true, university: 'IBA Karachi' },
  { country: 'Pakistan', countryCode: 'PK', region: 'Punjab', city: 'Lahore', district: 'DHA Phase 5', lat: 31.4697, lng: 74.4050, approximateOnly: true, university: 'LUMS' },
  { country: 'Pakistan', countryCode: 'PK', region: 'ICT', city: 'Islamabad', district: 'F-7 Markaz', lat: 33.7215, lng: 73.0561, approximateOnly: true, university: 'NUST' },
  { country: 'United Arab Emirates', countryCode: 'AE', region: 'Dubai', city: 'Dubai', district: 'Dubai Marina', lat: 25.0805, lng: 55.1403, approximateOnly: true, university: 'AUS Sharjah' },
  { country: 'United Kingdom', countryCode: 'GB', region: 'England', city: 'London', district: 'Canary Wharf', lat: 51.5054, lng: -0.0235, approximateOnly: true, university: 'UCL' },
  { country: 'United States', countryCode: 'US', region: 'New York', city: 'New York', district: 'Midtown West', lat: 40.7580, lng: -73.9855, approximateOnly: true, university: 'NYU' },
  { country: 'Saudi Arabia', countryCode: 'SA', region: 'Riyadh', city: 'Riyadh', district: 'Al Olaya', lat: 24.7136, lng: 46.6753, approximateOnly: true, university: 'King Saud University' },
  { country: 'Canada', countryCode: 'CA', region: 'Ontario', city: 'Toronto', district: 'Downtown Core', lat: 43.6532, lng: -79.3832, approximateOnly: true, university: 'University of Toronto' },
  { country: 'Australia', countryCode: 'AU', region: 'Victoria', city: 'Melbourne', district: 'Carlton', lat: -37.8005, lng: 144.9631, approximateOnly: true, university: 'University of Melbourne' },
  { country: 'Singapore', countryCode: 'SG', region: 'Central', city: 'Singapore', district: 'Orchard Road', lat: 1.3048, lng: 103.8318, approximateOnly: true, university: 'NUS' },
];

const BLUEPRINTS: CategoryBlueprint[] = [
  {
    category: 'housing',
    image: '/category-housing.jpg',
    storeNames: ['Rent Kr Homes Direct', 'Harbour Estates', 'Skyline Living PK', 'UrbanNest Properties'],
    subcategories: ['Houses & Apartments', 'Rooms & Shared', 'Student Housing', 'Hostels & Dorms', 'Offices & Commercial', 'Shops & Warehouses', 'Holiday Homes', 'Luxury Villas', 'Parking Spaces', 'Meeting Rooms'],
    adjectives: ['Furnished', 'Sunny', 'Corner', 'Modern', 'Executive', 'Renovated', 'Quiet', 'Serviced'],
    nouns: ['2-Bed Apartment', 'Studio Suite', 'Family Villa', 'Shared Room', 'Co-Working Office', 'Storage Warehouse', 'Holiday Flat', 'Roof Terrace Lounge', 'Covered Parking Bay', 'Boardroom'],
    modes: ['rent', 'book'],
    priceUnit: 'month',
    minPrice: 18000,
    maxPrice: 280000,
    depositRatio: 0.8,
    microRental: false,
    tryBeforeBuy: false,
    count: 50,
  },
  {
    category: 'vehicles',
    image: '/category-transport.jpg',
    storeNames: ['Rent Kr Mobility', 'PrimeDrive Fleet', 'MetroRide Direct', 'GreenEV Rentals'],
    subcategories: ['Cars & Luxury', 'Motorcycles & Scooters', 'Bicycles & E-Bikes', 'Trucks & Commercial', 'Moving Vans', 'Electric Vehicles', 'Taxi & Airport Transfers', 'Chauffeur Services'],
    adjectives: ['Hybrid', 'Electric', 'Luxury', 'Automatic', 'City', 'Executive', 'Heavy-Duty', 'Fuel-Saver'],
    nouns: ['Sedan', 'SUV', 'Commuter Scooter', 'E-Bike', 'Cargo Van', 'Moving Truck', 'Airport Transfer SUV', 'Chauffeur Car'],
    modes: ['rent', 'book'],
    priceUnit: 'day',
    minPrice: 1200,
    maxPrice: 38000,
    depositRatio: 1.5,
    microRental: true,
    tryBeforeBuy: false,
    count: 50,
  },
  {
    category: 'groceries',
    image: '/category-outdoor.jpg',
    storeNames: ['FreshCart Mart', 'GreenBasket Organics', 'CitySuperstore', 'DailyNeeds Express'],
    subcategories: ['Fruits & Vegetables', 'Meat & Seafood', 'Dairy Products', 'Rice Flour & Grains', 'Cooking Essentials', 'Frozen Foods', 'Snacks & Beverages', 'Cleaning Products', 'Personal Care', 'Baby Essentials', 'Pet Supplies'],
    adjectives: ['Organic', 'Farm-Fresh', 'Premium', 'Family Pack', 'Artisan', 'Pure', 'Daily Value', 'Eco-Safe'],
    nouns: ['Produce Basket', 'Chicken Fillet 1kg', 'Full Cream Milk 4L', 'Basmati Rice 5kg', 'Extra Virgin Olive Oil', 'Frozen Berry Mix', 'Sparkling Water Crate', 'Laundry Detergent', 'Oat Soap Bundle', 'Diaper Value Pack'],
    modes: ['buy', 'order'],
    priceUnit: 'item',
    minPrice: 350,
    maxPrice: 6800,
    depositRatio: 0,
    microRental: false,
    tryBeforeBuy: false,
    count: 50,
  },
  {
    category: 'food',
    image: '/category-hotels.jpg',
    storeNames: ['Oven & Crumb Bakery', 'SpiceHouse Kitchen', 'Brioche Craft Cafe', 'Roast & Grill'],
    subcategories: ['Restaurants', 'Fast Food', 'Local Cuisine', 'Cafes', 'Bakeries & Bread', 'Custom Cakes', 'Desserts', 'Pizza & Burgers', 'Healthy Bowls', 'Catering Services'],
    adjectives: ['Wood-Fired', 'Artisan', 'Chef Special', 'Crispy', 'Gourmet', 'Freshly Baked', 'Signature', 'Healthy'],
    nouns: ['Sourdough Loaf', 'Belgian Chocolate Cake', 'Truffle Smash Burger', 'Margherita Pizza', 'Biryani Family Platter', 'Protein Quinoa Bowl', 'Pastry Assortment Box', 'Catering Buffet (10 pax)'],
    modes: ['order', 'book'],
    priceUnit: 'item',
    minPrice: 450,
    maxPrice: 12000,
    depositRatio: 0,
    microRental: false,
    tryBeforeBuy: false,
    count: 45,
  },
  {
    category: 'medicines',
    image: '/about-person.jpg',
    storeNames: ['HealthPlus Pharmacy', 'CareRx Verified', 'MediTrust Express', 'WellLife Dispensary'],
    subcategories: ['Prescription Rx', 'Pain & Fever Relief', 'Cold & Allergy', 'Vitamins & Supplements', 'First Aid & Wound Care', 'Diabetes Care', 'Heart & Blood Pressure', 'Mother & Baby Care', 'Diagnostic Devices', 'Skin & Derma'],
    adjectives: ['Clinical', 'Pharmacist-Checked', 'Daily', 'Gentle', 'Rapid-Action', 'Sterile', 'Certified', 'Travel-Size'],
    nouns: ['Paracetamol 500mg Box', 'Vitamin D3 2000IU', 'Allergy Relief Pack', 'First Aid Trauma Kit', 'Digital Blood Pressure Monitor', 'Blood Glucose Strip Pack', 'Oral Rehydration Sachets', 'Antiseptic Dressing Set', 'Pediatric Care Kit', 'Nebulizer Machine'],
    modes: ['order', 'buy', 'rent'],
    priceUnit: 'item',
    minPrice: 280,
    maxPrice: 14500,
    depositRatio: 0,
    microRental: false,
    tryBeforeBuy: false,
    count: 45,
  },
  {
    category: 'fashion',
    image: '/hero-person.jpg',
    storeNames: ['Atelier Karachi', 'Moda Collective', 'Heritage Loom', 'Stride Athletics'],
    subcategories: ['Men Clothing', 'Women Clothing', 'Kids Clothing', 'Shoes & Footwear', 'Sportswear', 'Formal Wear', 'Traditional Wear', 'Bags & Watches', 'Jewellery', 'Seasonal Collections'],
    adjectives: ['Tailored', 'Embroidered', 'Minimalist', 'Leather', 'Merino', 'Athletic', 'Festive', 'Classic'],
    nouns: ['Linen Blazer', 'Evening Sherwani Rental', 'Silk Kurta Set', 'Running Shoes', 'Chronograph Watch', 'Leather Tote Bag', 'Bridal Clutch', 'Winter Trench Coat'],
    modes: ['buy', 'rent'],
    priceUnit: 'day',
    minPrice: 1500,
    maxPrice: 26000,
    depositRatio: 0.5,
    microRental: false,
    tryBeforeBuy: false,
    count: 40,
  },
  {
    category: 'electronics',
    image: '/category-electronics.jpg',
    storeNames: ['TechVault Rent Kr', 'PixelRig Studio', 'BytePro Direct', 'SmartHub Tech'],
    subcategories: ['Smartphones', 'Laptops', 'Desktop PCs', 'Monitors', 'Televisions', 'Cameras & Lenses', 'Gaming Consoles', 'Tablets', 'Audio Devices', 'Smart Home', 'Printers & Networking'],
    adjectives: ['Pro', 'Creator', 'Ultra-Slim', '4K', 'Wireless', 'Studio', 'Gaming', 'Enterprise'],
    nouns: ['Mirrorless Camera Kit', 'M-Class Laptop', 'OLED Gaming Monitor', 'Flagship Smartphone', 'VR Headset', 'Portable Projector', 'Podcast Mic Rig', 'Mesh Wi-Fi 6E Kit', 'Thermal Printer'],
    modes: ['rent', 'buy'],
    priceUnit: 'day',
    minPrice: 900,
    maxPrice: 18500,
    depositRatio: 2.0,
    microRental: true,
    tryBeforeBuy: true,
    count: 45,
  },
  {
    category: 'furniture',
    image: '/category-housing.jpg',
    storeNames: ['HomeCraft Living', 'NordicForm Rentals', 'OfficeLine Furnish', 'ComfortSpace'],
    subcategories: ['Sofas', 'Beds & Mattresses', 'Tables & Desks', 'Chairs', 'Wardrobes', 'Kitchen Equipment', 'Home Appliances', 'Lighting & Decor', 'Office Furniture', 'Garden Furniture'],
    adjectives: ['Solid Oak', 'Ergonomic', 'Velvet', 'Minimal', 'Modular', 'Smart', 'Foldable', 'Scandinavian'],
    nouns: ['3-Seater Sofa', 'Queen Memory Bed', 'Standing Desk', 'Mesh Office Chair', 'Sliding Wardrobe', 'Espresso Machine', 'Patio Lounge Set', 'Floor Lamp'],
    modes: ['rent', 'buy'],
    priceUnit: 'month',
    minPrice: 2500,
    maxPrice: 32000,
    depositRatio: 1.0,
    microRental: false,
    tryBeforeBuy: true,
    count: 35,
  },
  {
    category: 'tools',
    image: '/category-outdoor.jpg',
    storeNames: ['BuildPro Rentals', 'SiteGear Direct', 'SoundStage Events', 'PowerTools Hub'],
    subcategories: ['Construction Equipment', 'Industrial Machinery', 'Power Tools', 'Gardening Tools', 'Cleaning Machines', 'Photography Rig', 'Event Equipment', 'Audio & Video Gear'],
    adjectives: ['Commercial', 'Cordless', 'Heavy-Duty', 'Laser-Guided', 'Portable', 'Industrial', 'Acoustic', 'Stage'],
    nouns: ['Rotary Hammer Drill', 'Pressure Washer', 'Concrete Mixer', 'PA Speaker Tower', 'LED Stage Wall', 'Lawn Mower', 'Scaffold Tower', 'Portable Generator'],
    modes: ['rent', 'book'],
    priceUnit: 'hour',
    minPrice: 350,
    maxPrice: 9500,
    depositRatio: 2.0,
    microRental: true,
    tryBeforeBuy: false,
    count: 35,
  },
  {
    category: 'education',
    image: '/testimonial-2.jpg',
    storeNames: ['CampusKey Global', 'ScholarBridge', 'StudyHub Direct', 'UniRelocate'],
    subcategories: ['Student Accommodation', 'University-Area Rentals', 'Study Desks & Kits', 'Student Laptops', 'Books & Textbooks', 'Tutoring', 'Language Classes', 'Application Support', 'Relocation Services'],
    adjectives: ['University-Verified', 'Semester', 'Academic', 'Guided', 'IELTS/SAT', 'Shared', 'Quiet', 'All-Inclusive'],
    nouns: ['Campus Dorm Room', 'Exam Prep Laptop Kit', 'Engineering Textbook Bundle', '1-on-1 Calculus Tutor', 'English Speaking Cohort', 'Visa & Relocation Pack', 'Study Desk Package'],
    modes: ['rent', 'book', 'hire', 'buy'],
    priceUnit: 'month',
    minPrice: 1200,
    maxPrice: 45000,
    depositRatio: 0.5,
    microRental: true,
    tryBeforeBuy: false,
    count: 35,
  },
  {
    category: 'services',
    image: '/category-vip.jpg',
    storeNames: ['FixIt Verified', 'SparkleHome Crew', 'ProTech Repairs', 'EventCraft Team'],
    subcategories: ['Cleaning', 'Plumbing', 'Electrical Work', 'Painting', 'Home Maintenance', 'Gardening', 'Moving Services', 'Photography', 'Event Management', 'Computer Repair', 'Installation'],
    adjectives: ['Certified', 'Same-Day', 'Background-Checked', 'Deep', 'Emergency', 'Insured', 'Express', 'Professional'],
    nouns: ['Deep Home Cleaning', 'Master Plumber Visit', 'Solar Panel Checkup', 'Interior Painting Crew', 'AC Servicing', 'Full Apartment Move', 'Wedding Photo Team', 'Laptop Screen Repair'],
    modes: ['book', 'hire'],
    priceUnit: 'hour',
    minPrice: 600,
    maxPrice: 18000,
    depositRatio: 0,
    microRental: true,
    tryBeforeBuy: false,
    count: 35,
  },
  {
    category: 'hiring',
    image: '/testimonial-3.jpg',
    storeNames: ['Rent Kr Talent', 'PrimeAgents Network', 'FlexStaff Pro', 'Verified Crew'],
    subcategories: ['One-Hour Hiring', 'Daily Workers', 'Weekly Contracts', 'Monthly Staffing', 'Full-Time Roles', 'Part-Time Roles', 'Fixed-Price Tasks', 'Property & Sales Agents'],
    adjectives: ['Vetted', 'On-Demand', 'Bilingual', 'Experienced', 'Licensed', 'Senior', 'Dedicated', 'Field'],
    nouns: ['Delivery Helper', 'Event Steward', 'Executive Driver', 'Sales Agent', 'Virtual Assistant', 'Warehouse Technician', 'Caregiver', 'Site Supervisor'],
    modes: ['hire', 'book'],
    priceUnit: 'hour',
    minPrice: 500,
    maxPrice: 65000,
    depositRatio: 0,
    microRental: true,
    tryBeforeBuy: false,
    count: 30,
  },
  {
    category: 'lifestyle',
    image: '/category-outdoor.jpg',
    storeNames: ['SummitGear Co.', 'Encore Music Rent', 'ActivePlay Club', 'PetJoy Essentials'],
    subcategories: ['Outdoor & Camping', 'Sports Equipment', 'Musical Instruments', 'Books & Stationery', 'Medical Accessibility', 'Travel Accessories', 'Event & Party Supplies', 'Art & Collectibles', 'Gaming Gear'],
    adjectives: ['4-Season', 'Tournament', 'Acoustic', 'Ergonomic', 'Travel', 'Collector', 'Premium', 'Complete'],
    nouns: ['Expedition Tent Kit', 'Electric Guitar & Amp', 'Tennis Pro Set', 'Wheelchair Rental', 'Hard-Shell Suitcase Pair', 'Board Game Night Box', 'Art Easel Studio Set', 'Camping Stove Bundle'],
    modes: ['rent', 'buy', 'book'],
    priceUnit: 'day',
    minPrice: 400,
    maxPrice: 11000,
    depositRatio: 0.8,
    microRental: true,
    tryBeforeBuy: true,
    count: 30,
  },
];

// Deterministic pseudo-random helper so seeds are identical across restarts
function seededRand(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function generate520PlusCatalog(ownerIds: { ahmed: string; sana: string }): ListingRecord[] {
  const items: ListingRecord[] = [];
  let seq = 1;

  for (const bp of BLUEPRINTS) {
    for (let i = 0; i < bp.count; i++) {
      const r1 = seededRand(seq * 1.13);
      const r2 = seededRand(seq * 2.37);
      const r3 = seededRand(seq * 3.71);
      const hub = INTERNATIONAL_HUBS[(seq + i) % INTERNATIONAL_HUBS.length];
      const subcat = bp.subcategories[i % bp.subcategories.length];
      const adj = bp.adjectives[(i + seq) % bp.adjectives.length];
      const noun = bp.nouns[(i * 2 + seq) % bp.nouns.length];
      const store = bp.storeNames[i % bp.storeNames.length];
      const isAhmed = i % 2 === 0;
      const priceRange = bp.maxPrice - bp.minPrice;
      const rawPrice = bp.minPrice + Math.round((priceRange * r1) / 50) * 50;
      const depositPkr = bp.depositRatio > 0 ? Math.round((rawPrice * bp.depositRatio) / 100) * 100 : 0;
      const rxRequired =
        bp.category === 'medicines' &&
        (subcat === 'Prescription Rx' || subcat === 'Heart & Blood Pressure' || subcat === 'Diabetes Care');

      const daysAgo = Math.floor(r2 * 45);
      const iso = new Date(Date.now() - daysAgo * 86_400_000).toISOString();

      items.push({
        id: `lst-${bp.category}-${String(i + 1).padStart(3, '0')}`,
        sku: `RKR-${bp.category.slice(0, 3).toUpperCase()}-${String(seq).padStart(4, '0')}`,
        ownerId: isAhmed ? ownerIds.ahmed : ownerIds.sana,
        ownerName: isAhmed ? 'Ahmed Khan' : 'Sana Tariq',
        storeName: store,
        title: `${adj} ${noun} — ${hub.city}`,
        category: bp.category,
        subcategory: subcat,
        modes: bp.modes,
        country: hub.country,
        city: hub.city,
        neighborhood: hub.district,
        location: {
          ...hub,
          lat: Number((hub.lat + (r2 - 0.5) * 0.04).toFixed(4)),
          lng: Number((hub.lng + (r3 - 0.5) * 0.04).toFixed(4)),
        },
        pricePerUnitPkr: rawPrice,
        priceUnit: bp.priceUnit,
        microRentalSupported: bp.microRental,
        micro5MinPricePkr: bp.microRental ? 280 : undefined, // ≈ $1 for 5 minutes!
        depositPkr,
        rating: Number((4.4 + r3 * 0.6).toFixed(1)),
        reviewCount: 8 + Math.floor(r1 * 180),
        verified: true,
        tryBeforeBuy: bp.tryBeforeBuy && i % 2 === 0,
        requiresPrescription: rxRequired,
        available: true,
        status: i === bp.count - 1 && (bp.category === 'electronics' || bp.category === 'medicines') ? 'pending' : 'approved',
        image: bp.image,
        description: rxRequired
          ? `Prescription-verified ${subcat.toLowerCase()} supplied by ${store} in ${hub.city}. Pharmacist review required prior to dispatch.`
          : `${adj} ${noun.toLowerCase()} in ${hub.district}, ${hub.city}. Managed by ${store} with Rent Kr escrow protection and unified bank-offer checkout.`,
        features: [
          bp.microRental ? '5-min micro-rental ($1)' : 'Direct verified rate',
          rxRequired ? 'Prescription required' : 'Escrow protected',
          store,
          hub.country,
        ],
        createdAt: iso,
        updatedAt: iso,
      });
      seq++;
    }
  }

  return items;
}

export const SUPPORTED_COUNTRIES = Array.from(
  new Map(
    INTERNATIONAL_HUBS.map((h) => [
      h.countryCode,
      { code: h.countryCode, name: h.country, city: h.city, region: h.region, university: h.university },
    ])
  ).values()
);
