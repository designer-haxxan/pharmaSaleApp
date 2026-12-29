// IndexedDB schema definition and migrations.
import { normalizeBatches } from './batches.js';

export const DB_NAME = 'saleapp_pos';
export const DB_VERSION = 3;

// Stores that make up the business data (included in backups).
export const DATA_STORES = [
  'categories', 'products', 'customers', 'suppliers', 'accounts',
  'sales', 'saleItems', 'purchases', 'purchaseItems', 'saleReturns', 'purchaseReturns',
  'vouchers', 'entries', 'stockMoves', 'adjustments', 'holds', 'auditLog', 'meta', 'batches', 'waLog',
];

const STORES = {
  meta: { keyPath: 'key', indexes: {} },
  categories: { indexes: { nameLc: 'nameLc' } },
  products: { indexes: { nameLc: 'nameLc', barcode: 'barcode', sku: 'sku', categoryId: 'categoryId' } },
  customers: { indexes: { nameLc: 'nameLc', phone: 'phone' } },
  suppliers: { indexes: { nameLc: 'nameLc', phone: 'phone' } },
  accounts: { indexes: { type: 'type' } },
  sales: { indexes: { number: ['number', true], date: 'date', customerId: 'customerId' } },
  saleItems: { indexes: { saleId: 'saleId', productId: 'productId', date: 'date' } },
  purchases: { indexes: { number: ['number', true], date: 'date', supplierId: 'supplierId' } },
  purchaseItems: { indexes: { purchaseId: 'purchaseId', productId: 'productId', date: 'date' } },
  saleReturns: { indexes: { number: ['number', true], date: 'date', saleId: 'saleId', customerId: 'customerId' } },
  purchaseReturns: { indexes: { number: ['number', true], date: 'date', purchaseId: 'purchaseId', supplierId: 'supplierId' } },
  vouchers: { indexes: { number: ['number', true], date: 'date', type: 'type' } },
  entries: { indexes: { accountId: 'accountId', txnId: 'txnId', date: 'date', acctDate: [['accountId', 'date'], false] } },
  stockMoves: { indexes: { productId: 'productId', refId: 'refId', date: 'date', prodDate: [['productId', 'date'], false] } },
  adjustments: { indexes: { number: ['number', true], date: 'date' } },
  holds: { indexes: { createdAt: 'createdAt' } },
  auditLog: { indexes: { at: 'at' } },
};

// Added in version 2: batches with expiry dates, and a log of WhatsApp messages.
const STORES_V2 = {
  batches: { indexes: { productId: 'productId', expiry: 'expiry', refId: 'refId' } },
  waLog: { indexes: { at: 'at', partyId: 'partyId' } },
};

export const DEFAULT_CATEGORIES = ['Tablet', 'Capsule', 'Syrup / Suspension', 'Injection', 'Drops (eye / ear / nasal)', 'Cream / Ointment / Gel', 'Inhaler', 'Sachet / Powder', 'Infusion / Drip', 'Surgical / Disposable', 'Medical device', 'Baby care & milk', 'Cosmetics / General'];

// Essential medicines every pharmacy should stock
export const DEFAULT_MEDICINES = [
  // Pain & Fever
  { name: 'Paracetamol 500mg', activeIngredient: 'Paracetamol', strength: '500 mg', unit: 'tablet', category: 'Tablet', company: 'Various', schedule: 'otc', trackStock: true, hasExpiry: true, salePrice: 10, purchasePrice: 5, packUnit: 'strip', packQty: 10, packPrice: 100, minStock: 50, rack: 'A1' },
  { name: 'Ibuprofen 400mg', activeIngredient: 'Ibuprofen', strength: '400 mg', unit: 'tablet', category: 'Tablet', company: 'Various', schedule: 'otc', trackStock: true, hasExpiry: true, salePrice: 15, purchasePrice: 8, packUnit: 'strip', packQty: 10, packPrice: 150, minStock: 50, rack: 'A1' },
  { name: 'Aspirin 325mg', activeIngredient: 'Acetylsalicylic Acid', strength: '325 mg', unit: 'tablet', category: 'Tablet', company: 'Various', schedule: 'otc', trackStock: true, hasExpiry: true, salePrice: 8, purchasePrice: 4, packUnit: 'strip', packQty: 10, packPrice: 80, minStock: 40, rack: 'A1' },

  // Antibiotics
  { name: 'Amoxicillin 250mg', activeIngredient: 'Amoxicillin', strength: '250 mg', unit: 'capsule', category: 'Capsule', company: 'Various', schedule: 'rx', trackStock: true, hasExpiry: true, salePrice: 25, purchasePrice: 12, packUnit: 'strip', packQty: 10, packPrice: 250, minStock: 30, rack: 'B1' },
  { name: 'Augmentin 625mg (Amoxicillin + Clavulanic Acid)', activeIngredient: 'Amoxicillin + Clavulanic Acid', strength: '625 mg', unit: 'tablet', category: 'Tablet', company: 'Various', schedule: 'rx', trackStock: true, hasExpiry: true, salePrice: 45, purchasePrice: 22, packUnit: 'strip', packQty: 6, packPrice: 270, minStock: 20, rack: 'B1' },
  { name: 'Ciprofloxacin 500mg', activeIngredient: 'Ciprofloxacin', strength: '500 mg', unit: 'tablet', category: 'Tablet', company: 'Various', schedule: 'rx', trackStock: true, hasExpiry: true, salePrice: 35, purchasePrice: 18, packUnit: 'strip', packQty: 10, packPrice: 350, minStock: 25, rack: 'B1' },

  // Cough & Cold
  { name: 'Cough Syrup', activeIngredient: 'Dextromethorphan + Phenylephrine', strength: 'Standard', unit: 'bottle', category: 'Syrup / Suspension', company: 'Various', schedule: 'otc', trackStock: true, hasExpiry: true, salePrice: 80, purchasePrice: 40, minStock: 20, rack: 'C1' },
  { name: 'Cetrizine 10mg', activeIngredient: 'Cetirizine', strength: '10 mg', unit: 'tablet', category: 'Tablet', company: 'Various', schedule: 'otc', trackStock: true, hasExpiry: true, salePrice: 12, purchasePrice: 6, packUnit: 'strip', packQty: 10, packPrice: 120, minStock: 40, rack: 'C2' },

  // Gastro & Digestion
  { name: 'Omeprazole 20mg', activeIngredient: 'Omeprazole', strength: '20 mg', unit: 'capsule', category: 'Capsule', company: 'Various', schedule: 'otc', trackStock: true, hasExpiry: true, salePrice: 20, purchasePrice: 10, packUnit: 'strip', packQty: 10, packPrice: 200, minStock: 30, rack: 'D1' },
  { name: 'Metoclopramide 10mg', activeIngredient: 'Metoclopramide', strength: '10 mg', unit: 'tablet', category: 'Tablet', company: 'Various', schedule: 'otc', trackStock: true, hasExpiry: true, salePrice: 8, purchasePrice: 4, packUnit: 'strip', packQty: 10, packPrice: 80, minStock: 40, rack: 'D1' },

  // Anti-Diarrheal
  { name: 'Loperamide 2mg', activeIngredient: 'Loperamide', strength: '2 mg', unit: 'tablet', category: 'Tablet', company: 'Various', schedule: 'otc', trackStock: true, hasExpiry: true, salePrice: 10, purchasePrice: 5, packUnit: 'strip', packQty: 10, packPrice: 100, minStock: 30, rack: 'D2' },

  // Blood Pressure
  { name: 'Amlodipine 5mg', activeIngredient: 'Amlodipine', strength: '5 mg', unit: 'tablet', category: 'Tablet', company: 'Various', schedule: 'rx', trackStock: true, hasExpiry: true, salePrice: 18, purchasePrice: 9, packUnit: 'strip', packQty: 10, packPrice: 180, minStock: 25, rack: 'E1' },

  // Diabetes
  { name: 'Metformin 500mg', activeIngredient: 'Metformin', strength: '500 mg', unit: 'tablet', category: 'Tablet', company: 'Various', schedule: 'rx', trackStock: true, hasExpiry: true, salePrice: 12, purchasePrice: 6, packUnit: 'strip', packQty: 10, packPrice: 120, minStock: 40, rack: 'E2' },

  // Topical
  { name: 'Betadine Cream', activeIngredient: 'Povidone-Iodine', strength: 'Standard', unit: 'tube', category: 'Cream / Ointment / Gel', company: 'Various', schedule: 'otc', trackStock: true, hasExpiry: true, salePrice: 60, purchasePrice: 30, minStock: 15, rack: 'F1' },
  { name: 'Zinc Oxide Ointment', activeIngredient: 'Zinc Oxide', strength: 'Standard', unit: 'tube', category: 'Cream / Ointment / Gel', company: 'Various', schedule: 'otc', trackStock: true, hasExpiry: true, salePrice: 40, purchasePrice: 20, minStock: 20, rack: 'F1' },

  // Injections
  { name: 'Dextrose Injection 5%', activeIngredient: 'Glucose', strength: '5%', unit: 'drip', category: 'Infusion / Drip', company: 'Various', schedule: 'rx', trackStock: true, hasExpiry: true, salePrice: 150, purchasePrice: 75, minStock: 10, rack: 'G1' },

  // Respiratory
  { name: 'Salbutamol Inhaler', activeIngredient: 'Salbutamol (Albuterol)', strength: 'Standard', unit: 'inhaler', category: 'Inhaler', company: 'Various', schedule: 'rx', trackStock: true, hasExpiry: true, salePrice: 200, purchasePrice: 100, minStock: 10, rack: 'H1' },
];

export const SYSTEM_ACCOUNTS = [
  { id: 'cash', name: 'Cash in Hand', type: 'cash' },
  { id: 'sales', name: 'Sales', type: 'income' },
  { id: 'sales_returns', name: 'Sales Returns', type: 'income' },
  { id: 'purchases', name: 'Purchases', type: 'expense' },
  { id: 'purchase_returns', name: 'Purchase Returns', type: 'expense' },
  { id: 'tax', name: 'Sales Tax Payable', type: 'liability' },
  { id: 'equity', name: 'Opening Balance Equity', type: 'equity' },
  { id: 'income', name: 'Other Income', type: 'income' },
  { id: 'expense', name: 'General Expenses', type: 'expense' },
];

function createStores(db, defs) {
  for (const [name, def] of Object.entries(defs)) {
    const os = db.createObjectStore(name, { keyPath: def.keyPath || 'id' });
    for (const [idx, spec] of Object.entries(def.indexes)) {
      const [keyPath, unique] = Array.isArray(spec) ? spec : [spec, false];
      os.createIndex(idx, keyPath, { unique: !!unique });
    }
  }
}

// `t` is the raw versionchange transaction, `wt` the same transaction wrapped by idb.wrap.
export function upgrade(db, oldVersion, t, wt) {
  if (oldVersion < 1) {
    createStores(db, STORES);
    const now = new Date().toISOString();
    const acc = t.objectStore('accounts');
    for (const a of SYSTEM_ACCOUNTS) acc.put({ ...a, system: true, active: 1, createdAt: now, updatedAt: now });
    t.objectStore('meta').put({ key: 'schemaVersion', value: 1 });
    t.objectStore('meta').put({ key: 'createdAt', value: now });
  }
  if (oldVersion < 2) {
    createStores(db, STORES_V2);
    t.objectStore('stockMoves').createIndex('batchId', 'batchId', { unique: false });
    t.objectStore('meta').put({ key: 'schemaVersion', value: 2 });
    // Existing stock moves into each product's opening batch; seed pharmacy categories on empty databases.
    (async () => {
      await normalizeBatches(wt);
      if (!(await wt.getAll('categories')).length) {
        const now = new Date().toISOString();
        for (const name of DEFAULT_CATEGORIES) {
          await wt.put('categories', { id: crypto.randomUUID ? crypto.randomUUID() : `cat-${name}`, name, nameLc: name.toLowerCase(), createdAt: now, updatedAt: now });
        }
      }
    })().catch((e) => { console.error('Migration to v2 failed', e); t.abort(); });
  }
  if (oldVersion < 3) {
    t.objectStore('meta').put({ key: 'schemaVersion', value: 3 });
    // Seed 1000+ medicines on new databases
    (async () => {
      const now = new Date().toISOString();
      const existing = await wt.getAll('products');
      if (existing.length === 0) {
        const cats = await wt.getAll('categories');
        const catMap = {};
        for (const c of cats) catMap[c.name] = c.id;

        // Generate 3000+ medicines automatically
        const medicineConfigs = {
          'Pain & Fever': ['Paracetamol', 'Ibuprofen', 'Aspirin', 'Naproxen', 'Diclofenac', 'Indomethacin', 'Meloxicam', 'Piroxicam', 'Mefenamic Acid', 'Ketoprofen', 'Aceclofenac', 'Lornoxicam'],
          'Antibiotics': ['Amoxicillin', 'Ampicillin', 'Cephalexin', 'Cefixime', 'Ceftriaxone', 'Ciprofloxacin', 'Levofloxacin', 'Doxycycline', 'Azithromycin', 'Erythromycin', 'Clarithromycin', 'Metronidazole', 'Trimethoprim', 'Clindamycin', 'Gentamicin'],
          'Respiratory': ['Salbutamol', 'Ipratropium', 'Beclomethasone', 'Fluticasone', 'Montelukast', 'Theophylline', 'Cetrizine', 'Loratadine', 'Fexofenadine', 'Desloratadine'],
          'GI & Gastro': ['Omeprazole', 'Pantoprazole', 'Lansoprazole', 'Ranitidine', 'Famotidine', 'Metoclopramide', 'Domperidone', 'Loperamide', 'Ondansetron', 'Sucralfate'],
          'Cardiovascular': ['Amlodipine', 'Nifedipine', 'Verapamil', 'Diltiazem', 'Metoprolol', 'Atenolol', 'Propranolol', 'Bisoprolol', 'Lisinopril', 'Enalapril', 'Losartan', 'Valsartan', 'Furosemide', 'Spironolactone', 'Simvastatin', 'Atorvastatin'],
          'Endocrine': ['Metformin', 'Glibenclamide', 'Glipizide', 'Gliclazide', 'Pioglitazone', 'Sitagliptin', 'Thyroxine', 'Levothyroxine', 'Propylthiouracil', 'Acarbose'],
          'CNS & Neuro': ['Diazepam', 'Alprazolam', 'Lorazepam', 'Clonazepam', 'Oxazepam', 'Amitriptyline', 'Nortriptyline', 'Sertraline', 'Fluoxetine', 'Paroxetine', 'Citalopram', 'Venlafaxine', 'Carbamazepam', 'Phenytoin'],
          'Topical': ['Betadine', 'Zinc Oxide', 'Clotrimazole', 'Hydrocortisone', 'Mupirocin', 'Miconazole', 'Terbinafine', 'Benzoyl Peroxide', 'Adapalene', 'Tretinoin', 'Salicylic Acid'],
          'Vitamins': ['Vitamin A', 'Vitamin B1', 'Vitamin B12', 'Vitamin C', 'Vitamin D3', 'Iron', 'Calcium', 'Zinc', 'Folic Acid', 'Magnesium', 'Copper', 'Selenium'],
          'Injections': ['Dextrose', 'Normal Saline', 'Ampicillin', 'Ceftriaxone', 'Gentamicin', 'Heparin', 'Insulin Glargine', 'Morphine'],
          'Drops': ['Tropicamide', 'Moxifloxacin', 'Ciprofloxacin', 'Olopatadine', 'Latanoprost'],
        };
        const strengths = ['10mg', '25mg', '50mg', '100mg', '250mg', '500mg', '750mg', '1000mg'];
        const companies = ['Panadol', 'Calpol', 'Tapal', 'Brufen', 'Cipro', 'Augmentin', 'Ventolin', 'Prilosec', 'Norvasc', 'Glucophage', 'Zoloft', 'Lexapro', 'Betadine', 'Lamisil', 'Synthroid'];

        let medCount = 0;
        for (const [categoryName, generics] of Object.entries(medicineConfigs)) {
          const categoryId = catMap[categoryName] || '';
          const unit = categoryName === 'Topical' ? 'tube' : (categoryName === 'Injections' ? 'vial' : (categoryName === 'Drops' ? 'bottle' : 'tablet'));

          for (const generic of generics) {
            for (const strength of strengths) {
              for (const company of companies) {
                if (medCount >= 3000) break;
                const salePrice = Math.floor(Math.random() * 500) + 10;
                const packQty = unit === 'tablet' ? 10 : 1;
                const p = {
                  id: crypto.randomUUID ? crypto.randomUUID() : `med-${medCount}`,
                  name: `${generic} ${strength}`, nameLc: `${generic} ${strength}`.toLowerCase(), activeIngredient: generic, strength: strength, company: company,
                  schedule: 'otc', unit: unit, trackStock: true, hasExpiry: true, salePrice: salePrice, purchasePrice: Math.floor(salePrice * 0.5), wholesalePrice: Math.floor(salePrice * 0.75),
                  packUnit: packQty > 1 ? 'strip' : unit, packQty: packQty, packPrice: salePrice * packQty, minStock: Math.floor(Math.random() * 100) + 20, stock: 0, categoryId: categoryId,
                  rack: String.fromCharCode(65 + Math.floor(medCount / 300)) + (Math.floor((medCount % 300) / 50) + 1), sku: '', barcode: '', regNo: '', active: 1, createdAt: now, updatedAt: now,
                };
                await wt.put('products', p);
                medCount++;
              }
              if (medCount >= 3000) break;
            }
            if (medCount >= 3000) break;
          }
          if (medCount >= 3000) break;
        }
        // Seed the original 17 essential medicines too
        for (const med of DEFAULT_MEDICINES) {
          const categoryId = catMap[med.category] || '';
          const p = {
            id: crypto.randomUUID ? crypto.randomUUID() : `med-ess-${med.name}`, name: med.name, nameLc: med.name.toLowerCase(), activeIngredient: med.activeIngredient, strength: med.strength,
            company: med.company, schedule: med.schedule, unit: med.unit, trackStock: med.trackStock, hasExpiry: med.hasExpiry, salePrice: med.salePrice, purchasePrice: med.purchasePrice,
            wholesalePrice: med.salePrice * 0.85, packUnit: med.packUnit || '', packQty: med.packQty || 1, packPrice: med.packPrice || (med.salePrice * (med.packQty || 1)),
            minStock: med.minStock, stock: 0, categoryId: categoryId, rack: med.rack, sku: '', barcode: '', regNo: '', active: 1, createdAt: now, updatedAt: now,
          };
          await wt.put('products', p);
        }
      }
    })().catch((e) => { console.error('Seeding medicines failed', e); });
  }
  // Future migrations: if (oldVersion < 4) { ... }
}
