import type { CategoryKey, Listing, ListingMode, PriceUnit } from './types.ts';

export type VerticalSlug =
  | 'property'
  | 'vehicles'
  | 'grocery'
  | 'food'
  | 'pharmacy'
  | 'fashion'
  | 'technology'
  | 'equipment'
  | 'education'
  | 'workers'
  | 'logistics'
  | 'travel'
  | 'local-services';

export interface VerticalFilterDef {
  key: string;
  label: string;
  options: string[];
}

export interface VerticalDefinition {
  slug: VerticalSlug;
  order: number;
  name: string;
  shortName: string;
  headline: string;
  description: string;
  accentColor: string;
  dbCategories: CategoryKey[];
  primaryCategory: CategoryKey;
  subcategories: Array<{ slug: string; label: string; match: string[] }>;
  defaultModes: ListingMode[];
  primaryActionLabel: string;
  supportsMicroRental: boolean;
  requiresComplianceNotice: boolean;
  complianceNotice?: string;
  filters: VerticalFilterDef[];
  sampleDisclaimer: string;
  bookingUnitOptions: PriceUnit[];
  routePath: string;
  apiBase: string;
}

export const VERTICAL_DEFINITIONS: VerticalDefinition[] = [
  {
    slug: 'property',
    order: 1,
    name: 'Property & Real Estate',
    shortName: 'Property',
    headline: 'Direct homes, apartments, hostels, offices & commercial spaces',
    description: 'Browse broker-free residential rentals, furnished suites, student hostels, offices, warehouses, parking bays, and event halls with privacy-safe approximate location previews.',
    accentColor: '#0284c7',
    dbCategories: ['housing'],
    primaryCategory: 'housing',
    subcategories: [
      { slug: 'houses', label: 'Houses & Villas', match: ['house', 'villa', 'home'] },
      { slug: 'apartments', label: 'Apartments & Flats', match: ['apartment', 'flat', 'studio', 'penthouse'] },
      { slug: 'hostels', label: 'Student Hostels', match: ['hostel', 'dorm', 'shared', 'room'] },
      { slug: 'offices', label: 'Offices & Co-working', match: ['office', 'cowork', 'workspace', 'commercial'] },
      { slug: 'warehouses', label: 'Warehouses & Parking', match: ['warehouse', 'storage', 'parking', 'garage'] },
      { slug: 'events', label: 'Event Halls & Venues', match: ['event', 'hall', 'venue', 'banquet'] },
    ],
    defaultModes: ['rent', 'book', 'buy'],
    primaryActionLabel: 'Schedule Viewing / Book',
    supportsMicroRental: false,
    requiresComplianceNotice: true,
    complianceNotice: 'Residential street addresses stay masked until booking confirmation to protect owner and tenant privacy.',
    filters: [
      { key: 'furnishing', label: 'Furnishing', options: ['All', 'Furnished', 'Semi-Furnished', 'Unfurnished'] },
      { key: 'leaseType', label: 'Lease Type', options: ['All', 'Short-Stay', 'Monthly', 'Annual', 'Purchase'] },
      { key: 'virtualTour', label: 'Tour', options: ['All', '3D Virtual Tour'] },
    ],
    sampleDisclaimer: 'Demonstration listings shown with sample pricing and approximate map coordinates.',
    bookingUnitOptions: ['day', 'week', 'month'],
    routePath: '/marketplace/property',
    apiBase: '/api/v1/verticals/property/listings',
  },
  {
    slug: 'vehicles',
    order: 2,
    name: 'Vehicles & Transportation',
    shortName: 'Vehicles',
    headline: 'Cars, EVs, bikes, luxury SUVs, chauffeurs & fleet rentals',
    description: 'Rent economy sedans, SUVs, electric bikes, commercial vans, airport transfers, and chauffeured rides with transparent mileage, fuel, transmission, and insurance terms.',
    accentColor: '#0891b2',
    dbCategories: ['vehicles'],
    primaryCategory: 'vehicles',
    subcategories: [
      { slug: 'cars', label: 'Cars & Sedans', match: ['car', 'sedan', 'hatchback', 'economy', 'executive'] },
      { slug: 'suvs', label: 'SUVs & Luxury', match: ['suv', 'luxury', '4x4', 'wedding', 'premium'] },
      { slug: 'bikes', label: 'Bikes & E-Scooters', match: ['bike', 'scooter', 'motorcycle', 'ev'] },
      { slug: 'vans', label: 'Vans & Trucks', match: ['van', 'truck', 'cargo', 'pickup', 'bus'] },
      { slug: 'transfers', label: 'Taxi & Airport Rides', match: ['taxi', 'airport', 'transfer', 'chauffeur'] },
    ],
    defaultModes: ['rent', 'book'],
    primaryActionLabel: 'Book Vehicle',
    supportsMicroRental: true,
    requiresComplianceNotice: true,
    complianceNotice: 'Valid driving license and refundable security deposit are verified prior to self-drive vehicle handover.',
    filters: [
      { key: 'transmission', label: 'Transmission', options: ['All', 'Automatic', 'Manual', 'Electric Drive'] },
      { key: 'fuel', label: 'Fuel Type', options: ['All', 'Petrol', 'Hybrid', 'Electric', 'Diesel'] },
      { key: 'insurance', label: 'Coverage', options: ['All', 'Full Coverage', 'Standard'] },
    ],
    sampleDisclaimer: 'Sample fleet availability, mileage, and insurance tiers for platform demonstration.',
    bookingUnitOptions: ['5min', '15min', '30min', 'hour', 'day', 'week', 'month', 'trip'],
    routePath: '/marketplace/vehicles',
    apiBase: '/api/v1/verticals/vehicles/listings',
  },
  {
    slug: 'grocery',
    order: 3,
    name: 'Grocery & Supermarket',
    shortName: 'Grocery',
    headline: 'Fresh produce, dairy, pantry staples & household essentials',
    description: 'Order daily groceries from neighborhood supermarkets and organic hubs with unit weights, stock indicators, cold-chain flags, and express doorstep delivery.',
    accentColor: '#059669',
    dbCategories: ['groceries'],
    primaryCategory: 'groceries',
    subcategories: [
      { slug: 'produce', label: 'Fresh Produce', match: ['produce', 'fruit', 'vegetable', 'organic', 'fresh'] },
      { slug: 'dairy', label: 'Dairy & Bakery', match: ['dairy', 'milk', 'egg', 'cheese', 'butter'] },
      { slug: 'pantry', label: 'Grains & Pantry', match: ['grain', 'rice', 'flour', 'oil', 'spice', 'pantry'] },
      { slug: 'meat', label: 'Meat & Seafood', match: ['meat', 'chicken', 'beef', 'fish', 'seafood'] },
      { slug: 'household', label: 'Household & Baby', match: ['household', 'clean', 'baby', 'pet', 'care'] },
    ],
    defaultModes: ['order', 'buy'],
    primaryActionLabel: 'Add to Basket',
    supportsMicroRental: false,
    requiresComplianceNotice: false,
    filters: [
      { key: 'coldChain', label: 'Storage', options: ['All', 'Chilled / Cold Chain', 'Pantry / Ambient'] },
      { key: 'dietary', label: 'Tag', options: ['All', 'Organic', 'Halal Certified', 'Family Pack'] },
    ],
    sampleDisclaimer: 'Demo supermarket inventory; live stock sync requires merchant POS integration.',
    bookingUnitOptions: ['item'],
    routePath: '/marketplace/grocery',
    apiBase: '/api/v1/verticals/grocery/listings',
  },
  {
    slug: 'food',
    order: 4,
    name: 'Bakery, Food & Restaurants',
    shortName: 'Food',
    headline: 'Local restaurants, artisan bakeries, cafes & catering meals',
    description: 'Discover freshly prepared restaurant dishes, celebration cakes, meal plans, and catering platters with prep time estimates, dietary tags, and live courier tracking.',
    accentColor: '#d97706',
    dbCategories: ['food'],
    primaryCategory: 'food',
    subcategories: [
      { slug: 'restaurants', label: 'Restaurants & Grills', match: ['restaurant', 'grill', 'dinner', 'biryani', 'burger', 'pizza'] },
      { slug: 'bakery', label: 'Bakery & Desserts', match: ['bakery', 'cake', 'pastry', 'dessert', 'bread'] },
      { slug: 'cafes', label: 'Cafes & Beverages', match: ['cafe', 'coffee', 'tea', 'juice', 'breakfast'] },
      { slug: 'catering', label: 'Catering & Meal Plans', match: ['catering', 'meal', 'plan', 'buffet', 'combo'] },
    ],
    defaultModes: ['order', 'book'],
    primaryActionLabel: 'Order Now',
    supportsMicroRental: false,
    requiresComplianceNotice: false,
    filters: [
      { key: 'dietary', label: 'Dietary', options: ['All', 'Halal', 'Vegetarian', 'Gluten-Free', 'Chef Special'] },
      { key: 'prepTime', label: 'Prep Time', options: ['All', 'Under 20 min', '20–40 min', 'Scheduled'] },
    ],
    sampleDisclaimer: 'Sample kitchen menus and estimated preparation windows for preview.',
    bookingUnitOptions: ['item', 'day', 'week'],
    routePath: '/marketplace/food',
    apiBase: '/api/v1/verticals/food/listings',
  },
  {
    slug: 'pharmacy',
    order: 5,
    name: 'Pharmacy & Healthcare',
    shortName: 'Pharmacy',
    headline: 'OTC wellness, medical devices & Rx-flagged essentials',
    description: 'Shop licensed wellness supplies, home medical gear, and prescription-flagged medicines with mandatory pharmacist review disclosures and safe storage notices.',
    accentColor: '#e11d48',
    dbCategories: ['medicines'],
    primaryCategory: 'medicines',
    subcategories: [
      { slug: 'otc', label: 'OTC Medicines', match: ['otc', 'pain', 'cold', 'allergy', 'fever'] },
      { slug: 'prescription', label: 'Prescription (Rx)', match: ['rx', 'prescription', 'antibiotic', 'insulin', 'heart'] },
      { slug: 'wellness', label: 'Vitamins & Wellness', match: ['vitamin', 'supplement', 'wellness', 'immunity'] },
      { slug: 'devices', label: 'Medical Devices', match: ['device', 'monitor', 'oxygen', 'wheelchair', 'nebulizer'] },
      { slug: 'firstaid', label: 'First Aid & Baby Care', match: ['first aid', 'bandage', 'baby', 'hygiene'] },
    ],
    defaultModes: ['order', 'rent', 'buy'],
    primaryActionLabel: 'Request / Order',
    supportsMicroRental: false,
    requiresComplianceNotice: true,
    complianceNotice: 'Items marked Rx require a valid prescription upload and licensed pharmacist approval before dispatch. Never self-medicate without professional medical advice.',
    filters: [
      { key: 'rxStatus', label: 'Prescription', options: ['All', 'OTC Only', 'Rx Required'] },
      { key: 'storage', label: 'Handling', options: ['All', 'Cold Chain', 'Standard Room'] },
    ],
    sampleDisclaimer: 'Demonstration pharmacy catalog only. Real Rx dispensing requires licensed pharmacy API verification.',
    bookingUnitOptions: ['item', 'day', 'week', 'month'],
    routePath: '/marketplace/pharmacy',
    apiBase: '/api/v1/verticals/pharmacy/listings',
  },
  {
    slug: 'fashion',
    order: 6,
    name: 'Fashion, Clothing & Lifestyle',
    shortName: 'Fashion',
    headline: 'Designer occasion wear, formal rentals, footwear & accessories',
    description: 'Rent bridal couture, tailored tuxedos, seasonal outfits, or buy curated apparel with size guides, fabric details, dry-cleaning guarantees, and damage-waiver options.',
    accentColor: '#9333ea',
    dbCategories: ['fashion'],
    primaryCategory: 'fashion',
    subcategories: [
      { slug: 'bridal', label: 'Bridal & Festive', match: ['bridal', 'wedding', 'lehenga', 'sherwani', 'festive'] },
      { slug: 'formal', label: 'Formal & Suits', match: ['suit', 'tuxedo', 'formal', 'blazer', 'dress'] },
      { slug: 'casual', label: 'Casual & Streetwear', match: ['casual', 'denim', 'jacket', 'kurta', 'shirt'] },
      { slug: 'footwear', label: 'Footwear & Bags', match: ['shoe', 'heel', 'sneaker', 'bag', 'clutch'] },
      { slug: 'accessories', label: 'Jewelry & Watches', match: ['watch', 'jewelry', 'sunglass', 'accessory'] },
    ],
    defaultModes: ['rent', 'buy'],
    primaryActionLabel: 'Reserve Size',
    supportsMicroRental: false,
    requiresComplianceNotice: false,
    filters: [
      { key: 'size', label: 'Size', options: ['All', 'XS / S', 'M', 'L', 'XL', 'Free Size'] },
      { key: 'occasion', label: 'Occasion', options: ['All', 'Wedding', 'Corporate', 'Evening', 'Everyday'] },
    ],
    sampleDisclaimer: 'Sample fashion inventory and size availability shown for preview.',
    bookingUnitOptions: ['day', 'week', 'item'],
    routePath: '/marketplace/fashion',
    apiBase: '/api/v1/verticals/fashion/listings',
  },
  {
    slug: 'technology',
    order: 7,
    name: 'Technology, Electronics & Gadgets',
    shortName: 'Tech',
    headline: 'Laptops, cinema cameras, drones, phones & Try Before You Buy',
    description: 'Rent flagship laptops, DSLR/cinema rigs, audio gear, gaming consoles, and phones with warranty badges, condition grades, 5-minute campus power banks, and Try Before You Buy.',
    accentColor: '#4f46e5',
    dbCategories: ['electronics'],
    primaryCategory: 'electronics',
    subcategories: [
      { slug: 'laptops', label: 'Laptops & Workstations', match: ['laptop', 'macbook', 'pc', 'monitor', 'workstation'] },
      { slug: 'cameras', label: 'Cameras & Cinema', match: ['camera', 'lens', 'cinema', 'gimbal', 'drone'] },
      { slug: 'phones', label: 'Phones & Tablets', match: ['phone', 'iphone', 'ipad', 'tablet', 'power'] },
      { slug: 'audio', label: 'Audio & Studio', match: ['audio', 'mic', 'speaker', 'headphone', 'dj'] },
      { slug: 'gaming', label: 'Gaming & VR', match: ['gaming', 'ps5', 'xbox', 'vr', 'console'] },
    ],
    defaultModes: ['rent', 'buy'],
    primaryActionLabel: 'Rent / Try First',
    supportsMicroRental: true,
    requiresComplianceNotice: false,
    filters: [
      { key: 'condition', label: 'Condition', options: ['All', 'Brand New', 'Like New', 'Studio Refurb'] },
      { key: 'warranty', label: 'Protection', options: ['All', 'Damage Waiver', 'Brand Warranty'] },
    ],
    sampleDisclaimer: 'Demonstration tech SKUs, serial grades, and warranty labels.',
    bookingUnitOptions: ['5min', '15min', '30min', 'hour', 'day', 'week', 'month', 'item'],
    routePath: '/marketplace/technology',
    apiBase: '/api/v1/verticals/technology/listings',
  },
  {
    slug: 'equipment',
    order: 8,
    name: 'Tools, Equipment & Machinery',
    shortName: 'Equipment',
    headline: 'Power tools, generators, scaffolding, home furniture & appliances',
    description: 'Source heavy construction gear, portable generators, event seating, office desks, and appliances with safety inspection dates and flexible hourly-to-monthly rental tiers.',
    accentColor: '#b45309',
    dbCategories: ['tools', 'furniture'],
    primaryCategory: 'tools',
    subcategories: [
      { slug: 'power-tools', label: 'Power Tools & Drills', match: ['drill', 'saw', 'grinder', 'tool', 'kit'] },
      { slug: 'generators', label: 'Generators & Heavy Gear', match: ['generator', 'compressor', 'pump', 'welder', 'machinery'] },
      { slug: 'scaffolding', label: 'Scaffolding & Ladders', match: ['scaffold', 'ladder', 'lift', 'crane', 'farm'] },
      { slug: 'furniture', label: 'Furniture & Appliances', match: ['sofa', 'bed', 'desk', 'chair', 'appliance', 'table'] },
    ],
    defaultModes: ['rent', 'buy', 'book'],
    primaryActionLabel: 'Reserve Equipment',
    supportsMicroRental: true,
    requiresComplianceNotice: true,
    complianceNotice: 'Heavy machinery rentals require operator safety confirmation and current equipment inspection sign-off.',
    filters: [
      { key: 'powerSource', label: 'Power Source', options: ['All', 'Cordless Battery', 'Electric 220V', 'Diesel / Petrol', 'Manual'] },
      { key: 'inspection', label: 'Safety Status', options: ['All', 'Inspected 2027'] },
    ],
    sampleDisclaimer: 'Sample machinery inspection timestamps and equipment rates.',
    bookingUnitOptions: ['5min', '15min', '30min', 'hour', 'day', 'week', 'month'],
    routePath: '/marketplace/equipment',
    apiBase: '/api/v1/verticals/equipment/listings',
  },
  {
    slug: 'education',
    order: 9,
    name: 'Student Hubs & Education',
    shortName: 'Education',
    headline: 'Textbooks, lab kits, tutoring & international student bundles',
    description: 'Built for local and international students: rent academic books, engineering lab kits, calculators, starter housing bundles, and verified tutoring sessions with student discounts.',
    accentColor: '#2563eb',
    dbCategories: ['education'],
    primaryCategory: 'education',
    subcategories: [
      { slug: 'textbooks', label: 'Textbooks & Notes', match: ['book', 'textbook', 'guide', 'exam', 'ielts'] },
      { slug: 'lab-kits', label: 'Lab & Engineering Kits', match: ['lab', 'kit', 'microscope', 'arduino', 'calculator'] },
      { slug: 'tutoring', label: 'Tutoring & Mentorship', match: ['tutor', 'course', 'coach', 'class', 'mentor'] },
      { slug: 'bundles', label: 'Student Starter Bundles', match: ['bundle', 'starter', 'hostel', 'visa', 'pack'] },
    ],
    defaultModes: ['rent', 'book', 'buy'],
    primaryActionLabel: 'Book Student Rate',
    supportsMicroRental: true,
    requiresComplianceNotice: false,
    filters: [
      { key: 'format', label: 'Format', options: ['All', 'Physical Rental', 'Live Online', 'Hybrid Bundle'] },
      { key: 'studentDiscount', label: 'Discount', options: ['All', 'Student ID 15% Off'] },
    ],
    sampleDisclaimer: 'Use promo STUDENT15 in demo checkout to preview student discount calculation.',
    bookingUnitOptions: ['5min', 'hour', 'day', 'week', 'month', 'item'],
    routePath: '/marketplace/education',
    apiBase: '/api/v1/verticals/education/listings',
  },
  {
    slug: 'workers',
    order: 10,
    name: 'Workers, Freelancers & Services',
    shortName: 'Workers',
    headline: 'Verified electricians, plumbers, movers, drivers & skilled pros',
    description: 'Hire background-checked tradespeople, domestic helpers, security guards, event staff, and freelance specialists by the hour, shift, or fixed project contract.',
    accentColor: '#0d9488',
    dbCategories: ['hiring'],
    primaryCategory: 'hiring',
    subcategories: [
      { slug: 'technicians', label: 'Electricians & Plumbers', match: ['electric', 'plumb', 'ac', 'hvac', 'technician'] },
      { slug: 'movers', label: 'Movers & Helpers', match: ['mover', 'pack', 'helper', 'loader', 'labor'] },
      { slug: 'drivers', label: 'Drivers & Security', match: ['driver', 'guard', 'security', 'chauffeur'] },
      { slug: 'domestic', label: 'Cleaning & Home Care', match: ['clean', 'maid', 'cook', 'care', 'gardener'] },
    ],
    defaultModes: ['hire', 'book'],
    primaryActionLabel: 'Hire Specialist',
    supportsMicroRental: true,
    requiresComplianceNotice: true,
    complianceNotice: 'Identity verification badges reflect completed checks in the trust system. Confirm task scope and safety gear before shift start.',
    filters: [
      { key: 'availability', label: 'Availability', options: ['All', 'Same-Day', 'Scheduled Shift', 'Full-Time'] },
      { key: 'experience', label: 'Experience', options: ['All', '5+ Years', '3+ Years', 'Verified Pro'] },
    ],
    sampleDisclaimer: 'Demonstration worker profiles and hourly rates; background check integrations are sandboxed.',
    bookingUnitOptions: ['hour', 'day', 'week', 'month', 'trip'],
    routePath: '/marketplace/workers',
    apiBase: '/api/v1/verticals/workers/listings',
  },
  {
    slug: 'logistics',
    order: 11,
    name: 'Delivery, Logistics & Moving',
    shortName: 'Logistics',
    headline: 'Same-day couriers, cargo vans, trucks & home moving fleets',
    description: 'Dispatch parcel couriers, cold-chain vans, heavy trucks, and full house-moving crews with payload capacity specs, ETA windows, and consent-based live tracking.',
    accentColor: '#0369a1',
    dbCategories: ['vehicles', 'hiring'],
    primaryCategory: 'vehicles',
    subcategories: [
      { slug: 'parcel', label: 'Express Parcel & Bike', match: ['bike', 'scooter', 'courier', 'delivery', 'express'] },
      { slug: 'cargo-vans', label: 'Cargo Vans & Pickups', match: ['van', 'pickup', 'cargo', 'loader', 'mini'] },
      { slug: 'trucks', label: 'Heavy Trucks & Freight', match: ['truck', 'freight', 'container', 'fleet', 'bus'] },
      { slug: 'moving', label: 'Home & Office Movers', match: ['mover', 'pack', 'shift', 'relocat', 'helper'] },
    ],
    defaultModes: ['book', 'hire'],
    primaryActionLabel: 'Dispatch / Book Route',
    supportsMicroRental: true,
    requiresComplianceNotice: false,
    filters: [
      { key: 'payload', label: 'Payload', options: ['All', 'Up to 30 kg', '500 kg – 1.5 Ton', '3+ Ton Truck'] },
      { key: 'etaWindow', label: 'Speed', options: ['All', 'Express 60 min', 'Same-Day', 'Scheduled Move'] },
    ],
    sampleDisclaimer: 'Live dispatch routes in preview use simulated demo tracking until GPS fleet keys are connected.',
    bookingUnitOptions: ['trip', 'hour', 'day'],
    routePath: '/marketplace/logistics',
    apiBase: '/api/v1/verticals/logistics/listings',
  },
  {
    slug: 'travel',
    order: 12,
    name: 'Travel, Events & Experiences',
    shortName: 'Travel',
    headline: 'Camping gear, outdoor adventures, sports kits & event setups',
    description: 'Plan trips, concerts, weddings, and weekend escapes with camping tents, musical instruments, sports gear, party decor, and destination activity rentals.',
    accentColor: '#16a34a',
    dbCategories: ['lifestyle'],
    primaryCategory: 'lifestyle',
    subcategories: [
      { slug: 'camping', label: 'Camping & Hiking', match: ['camp', 'tent', 'hike', 'outdoor', 'bbq'] },
      { slug: 'sports', label: 'Sports & Fitness', match: ['sport', 'cycle', 'kayak', 'tennis', 'golf', 'gym'] },
      { slug: 'music', label: 'Music & Instruments', match: ['music', 'guitar', 'piano', 'drum', 'sound'] },
      { slug: 'events', label: 'Party & Event Decor', match: ['event', 'party', 'decor', 'stage', 'light', 'baby'] },
    ],
    defaultModes: ['rent', 'book'],
    primaryActionLabel: 'Book Experience',
    supportsMicroRental: true,
    requiresComplianceNotice: false,
    filters: [
      { key: 'cancellation', label: 'Cancellation', options: ['All', 'Free 24h Cancel', 'Flexible'] },
      { key: 'groupSize', label: 'Group Size', options: ['All', 'Solo / Duo', '4–8 Guests', 'Event 20+'] },
    ],
    sampleDisclaimer: 'Sample experience packages, cancellation terms, and group capacities.',
    bookingUnitOptions: ['5min', 'hour', 'day', 'week'],
    routePath: '/marketplace/travel',
    apiBase: '/api/v1/verticals/travel/listings',
  },
  {
    slug: 'local-services',
    order: 13,
    name: 'Local Services & Business Deals',
    shortName: 'Local',
    headline: 'Verified consultants, IT/design experts, repairs & local partner deals',
    description: 'Access neighborhood professionals across IT, legal consulting, photography, tutoring, repairs, and cleaning paired with participating bank discounts and loyalty rewards.',
    accentColor: '#7c3aed',
    dbCategories: ['services'],
    primaryCategory: 'services',
    subcategories: [
      { slug: 'digital', label: 'IT, Web & Design', match: ['it', 'web', 'design', 'software', 'seo', 'marketing'] },
      { slug: 'media', label: 'Photo, Video & Events', match: ['photo', 'video', 'shoot', 'wedding', 'drone'] },
      { slug: 'advisory', label: 'Legal & Accounting', match: ['legal', 'tax', 'account', 'consult', 'visa'] },
      { slug: 'repairs', label: 'Repairs & Cleaning', match: ['repair', 'clean', 'mainten', 'salon', 'pest'] },
    ],
    defaultModes: ['hire', 'book'],
    primaryActionLabel: 'Book Local Pro',
    supportsMicroRental: false,
    requiresComplianceNotice: false,
    filters: [
      { key: 'partnerTier', label: 'Tier', options: ['All', 'Verified Partner', 'Top Rated', 'Corporate Ready'] },
      { key: 'deliveryMode', label: 'Delivery', options: ['All', 'On-Site Visit', 'Remote / Online'] },
    ],
    sampleDisclaimer: 'Local business offers and bank partner promotions are sample configurations for testing.',
    bookingUnitOptions: ['hour', 'day', 'week', 'month', 'item'],
    routePath: '/marketplace/local-services',
    apiBase: '/api/v1/verticals/local-services/listings',
  },
];

export function getVerticalBySlug(slug: string): VerticalDefinition | undefined {
  const clean = slug.trim().toLowerCase();
  return VERTICAL_DEFINITIONS.find((v) => v.slug === clean);
}

export function getVerticalForCategory(category: CategoryKey): VerticalDefinition {
  const map: Record<CategoryKey, VerticalSlug> = {
    housing: 'property',
    vehicles: 'vehicles',
    groceries: 'grocery',
    food: 'food',
    medicines: 'pharmacy',
    fashion: 'fashion',
    electronics: 'technology',
    furniture: 'equipment',
    tools: 'equipment',
    education: 'education',
    services: 'local-services',
    hiring: 'workers',
    lifestyle: 'travel',
  };
  return VERTICAL_DEFINITIONS.find((v) => v.slug === map[category]) || VERTICAL_DEFINITIONS[0];
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pick<T>(arr: T[], seed: number, offset = 0): T {
  return arr[(seed + offset) % arr.length];
}

export interface VerticalSpecPair {
  label: string;
  value: string;
}

export function deriveVerticalSpecs(listing: Listing, verticalSlug?: VerticalSlug): VerticalSpecPair[] {
  const slug = verticalSlug || getVerticalForCategory(listing.category).slug;
  const s = hashSeed(listing.id + ':' + listing.sku);

  switch (slug) {
    case 'property':
      return [
        { label: 'Bedrooms / Units', value: `${1 + (s % 5)} BR` },
        { label: 'Area', value: `${650 + (s % 18) * 150} sq ft` },
        { label: 'Furnishing', value: pick(['Furnished', 'Semi-Furnished', 'Unfurnished'], s) },
        { label: 'Lease Type', value: pick(['Monthly', 'Short-Stay', 'Annual', 'Purchase'], s, 1) },
        { label: 'Tour', value: s % 2 === 0 ? '3D Virtual Tour' : 'In-Person Viewing' },
      ];
    case 'vehicles':
      return [
        { label: 'Year', value: `${2021 + (s % 6)}` },
        { label: 'Transmission', value: pick(['Automatic', 'Manual', 'Electric Drive'], s) },
        { label: 'Fuel', value: pick(['Petrol', 'Hybrid', 'Electric', 'Diesel'], s, 2) },
        { label: 'Mileage Limit', value: `${150 + (s % 4) * 50} km/day` },
        { label: 'Insurance', value: s % 3 === 0 ? 'Full Coverage' : 'Standard' },
      ];
    case 'grocery':
      return [
        { label: 'Pack Size', value: pick(['500 g', '1 kg', '2 kg Pack', '6-Pack', '1 Litre'], s) },
        { label: 'Stock', value: s % 7 === 0 ? 'Low Stock (6 left)' : 'In Stock' },
        { label: 'Handling', value: s % 2 === 0 ? 'Chilled / Cold Chain' : 'Pantry / Ambient' },
        { label: 'Store Rating', value: `${listing.rating.toFixed(1)} / 5` },
        { label: 'Quality Tag', value: pick(['Organic', 'Halal Certified', 'Family Pack'], s, 1) },
      ];
    case 'food':
      return [
        { label: 'Prep Time', value: `${15 + (s % 6) * 5} min` },
        { label: 'Portion', value: pick(['Serves 1', 'Serves 2', 'Family (4)', 'Catering (10+)'], s) },
        { label: 'Dietary', value: pick(['Halal', 'Vegetarian', 'Gluten-Free', 'Chef Special'], s, 1) },
        { label: 'Cuisine', value: pick(['Desi Grill', 'Artisan Bakery', 'Continental', 'Cafe Bar'], s, 2) },
        { label: 'Delivery', value: 'Live Courier ETA' },
      ];
    case 'pharmacy':
      return [
        { label: 'Prescription', value: listing.requiresPrescription ? 'Rx Required' : 'OTC Available' },
        { label: 'Pharmacist Review', value: listing.requiresPrescription ? 'Mandatory' : 'Optional' },
        { label: 'Handling', value: s % 3 === 0 ? 'Cold Chain (2–8°C)' : 'Standard Room' },
        { label: 'Age Check', value: listing.requiresPrescription ? '18+ Verified' : 'General' },
        { label: 'Compliance', value: 'Sample Catalog Item' },
      ];
    case 'fashion':
      return [
        { label: 'Sizes', value: pick(['S, M, L', 'XS / S, M', 'M, L, XL', 'Free Size'], s) },
        { label: 'Material', value: pick(['Silk Blend', 'Organic Cotton', 'Italian Wool', 'Linen'], s, 1) },
        { label: 'Occasion', value: pick(['Wedding', 'Corporate', 'Evening', 'Everyday'], s, 2) },
        { label: 'Hygiene', value: 'Dry-Cleaned Included' },
        { label: 'Damage Waiver', value: 'Optional at Checkout' },
      ];
    case 'technology':
      return [
        { label: 'Condition', value: pick(['Brand New', 'Like New', 'Studio Refurb'], s) },
        { label: 'Warranty', value: s % 2 === 0 ? 'Damage Waiver' : 'Brand Warranty' },
        { label: 'Accessories', value: 'Charger + Carry Case' },
        { label: 'Try Before Buy', value: listing.tryBeforeBuy ? 'Eligible (3-Day)' : 'Rental / Purchase' },
        { label: 'Power Tier', value: pick(['USB-C Fast Charge', 'Battery Pack Ready', 'Pro AC Adapter'], s, 1) },
      ];
    case 'equipment':
      return [
        { label: 'Power Source', value: pick(['Cordless Battery', 'Electric 220V', 'Diesel / Petrol', 'Manual'], s) },
        { label: 'Inspection', value: 'Inspected 2027' },
        { label: 'Delivery', value: 'Site Drop-off Available' },
        { label: 'Operator Guide', value: 'Included Digital PDF' },
        { label: 'Rate Options', value: listing.microRentalSupported ? '5-min to Monthly' : 'Daily / Weekly' },
      ];
    case 'education':
      return [
        { label: 'Format', value: pick(['Physical Rental', 'Live Online', 'Hybrid Bundle'], s) },
        { label: 'Academic Level', value: pick(['Undergrad', 'Postgrad', 'Exam Prep', 'Professional'], s, 1) },
        { label: 'Student Promo', value: 'STUDENT15 Eligible' },
        { label: 'Pickup Hub', value: listing.location.university || listing.city },
        { label: 'Extension', value: '1-Tap Semester Renew' },
      ];
    case 'workers':
      return [
        { label: 'Experience', value: `${3 + (s % 9)} Years` },
        { label: 'Availability', value: pick(['Same-Day', 'Scheduled Shift', 'Full-Time'], s) },
        { label: 'Verification', value: listing.verified ? 'ID Checked' : 'Pending Review' },
        { label: 'Tools', value: s % 2 === 0 ? 'Brings Own Kit' : 'On-Site Kit' },
        { label: 'Rate Model', value: 'Hourly / Shift' },
      ];
    case 'logistics':
      return [
        { label: 'Payload', value: pick(['Up to 30 kg', '500 kg – 1.5 Ton', '3+ Ton Truck'], s) },
        { label: 'ETA Window', value: pick(['Express 60 min', 'Same-Day', 'Scheduled Move'], s, 1) },
        { label: 'Tracking', value: 'Consent-Based (Demo)' },
        { label: 'Loading Help', value: s % 2 === 0 ? '1–2 Helpers Optional' : 'Driver Assisted' },
        { label: 'Insurance', value: 'Transit Protection' },
      ];
    case 'travel':
      return [
        { label: 'Group Size', value: pick(['Solo / Duo', '4–8 Guests', 'Event 20+'], s) },
        { label: 'Cancellation', value: s % 2 === 0 ? 'Free 24h Cancel' : 'Flexible' },
        { label: 'Setup Guide', value: 'Included' },
        { label: 'Seasonality', value: 'All-Season Ready' },
        { label: 'Check-In', value: 'QR Instant Handover' },
      ];
    default:
      return [
        { label: 'Tier', value: pick(['Verified Partner', 'Top Rated', 'Corporate Ready'], s) },
        { label: 'Delivery', value: s % 2 === 0 ? 'On-Site Visit' : 'Remote / Online' },
        { label: 'Response Time', value: '< 15 min avg' },
        { label: 'Loyalty Points', value: '+2x Reward Eligible' },
        { label: 'Invoice', value: 'Locked Multi-Currency' },
      ];
  }
}

export function matchesVertical(listing: Listing, vertical: VerticalDefinition): boolean {
  if (!vertical.dbCategories.includes(listing.category)) return false;
  if (vertical.slug === 'logistics') {
    const hay = `${listing.title} ${listing.subcategory} ${listing.description}`.toLowerCase();
    return (
      listing.category === 'hiring' ||
      /van|truck|cargo|bike|scooter|courier|pickup|delivery|mover|loader|transfer|bus|fleet/.test(hay)
    );
  }
  return true;
}

export function matchesSubcategory(listing: Listing, vertical: VerticalDefinition, subSlug: string): boolean {
  const clean = subSlug.trim().toLowerCase();
  if (!clean || clean === 'all') return true;
  const sub = vertical.subcategories.find((s) => s.slug === clean);
  const hay = `${listing.title} ${listing.subcategory} ${listing.description}`.toLowerCase();
  if (!sub) {
    return hay.includes(clean.replace(/-/g, ' '));
  }
  if (sub.match.some((m) => hay.includes(m))) return true;
  // Soft fallback for deterministic subcategory slicing so deep-links always show rich results
  const idx = vertical.subcategories.findIndex((s) => s.slug === clean);
  if (idx >= 0) {
    return hashSeed(listing.id) % vertical.subcategories.length === idx;
  }
  return false;
}
