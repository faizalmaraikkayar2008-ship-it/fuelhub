import type { AppLanguage } from '../types/fuelHub';

export interface AppStrings {
  // Brand & Shell
  appTitle: string;
  allFeatures: string;
  autoSaved: string;
  startShift: string;
  quickActions: string;
  settings: string;
  fuelPrice: string;
  shiftHistory: string;
  pumpCountSettings: string;
  noCompletedShifts: string;
  completedShiftsCount: (n: number) => string;

  // Navigation Tabs (12 total)
  navHome: string;
  navHomeFull: string;
  navAccounts: string;
  navOil: string;
  navOilFull: string;
  navWater: string;
  navDutyPayment: string;
  navPaytm: string;
  navOutstanding: string;
  navExpenses: string;
  navDenomination: string;
  navFuelPrice: string;
  navSettle: string;
  navSettleFull: string;
  navSettings: string;

  // Common Actions & Words
  save: string;
  update: string;
  cancel: string;
  cancelEdit: string;
  edit: string;
  delete: string;
  confirmDelete: string;
  manage: string;
  done: string;
  clear: string;
  amount: string;
  entries: string;
  shiftEntries: string;
  optional: string;
  tapToSelect: string;

  // Home (Pump Reading)
  petrol: string;
  diesel: string;
  powerPetrol: string;
  petrolTotal: string;
  dieselTotal: string;
  powerPetrolTotal: string;
  totalFuelSales: string;
  allPumps: string;
  pumpWord: string;
  openingMeter: string;
  closingMeter: string;
  pricePerL: string;
  litresSold: string;
  testingMinus5: string;
  closingLessOpen: string;
  applyToAll: (price: string) => string;
  noPumpsConfigured: (fuel: string) => string;

  // Fuel Price
  fuelPriceSubtitle: string;
  todaysFuelRates: string;
  setFuelPrices: string;
  petrolPriceLabel: string;
  dieselPriceLabel: string;
  powerPetrolPriceLabel: string;
  saveFuelPrices: string;
  fuelPricesSavedNotice: string;
  autoFetchRatesTitle: string;
  autoFetchRatesBtn: string;
  fetchingRates: string;
  selectCity: string;
  confirmAndSaveRates: string;

  // Accounts
  accountsSubtitle: string;
  quickAccountEntry: string;
  editAccountEntry: string;
  savedAccounts: string;
  selectedAccount: string;
  noneSelected: string;
  vehicleNumber: string;
  litres: string;
  fuelType: string;
  pump: string;
  pricePerLitre: string;
  autoFilledOverride: string;
  addEntry: string;
  updateEntry: string;
  noTransactionsAccount: string;
  totalLitres: string;
  totalAmount: string;
  totalAccountLitres: string;
  totalAccountCredit: string;
  addAccountVehicle: string;
  newAccountPlaceholder: string;
  addAccount: string;
  manageAccounts: string;

  // Oil
  oilSubtitle: string;
  addOilSale: string;
  editOilSale: string;
  oilName: string;
  bottlesSold: string;
  pricePerBottle: string;
  addSale: string;
  updateSale: string;
  dutyOilTitle: string;
  dutyOilSubtitle: string;
  openingReading: string;
  closingReading: string;
  bottlesEntries: string;
  totalOilSales: string;
  itemTotals: string;
  addCustomOilName: string;
  noOilSalesYet: string;

  // Water
  waterSubtitle: string;
  quantity: string;
  totalQuantity: string;
  totalWaterSales: string;
  noWaterSalesYet: string;

  // Duty Payment
  dutyPaymentSubtitle: string;
  addDutyPayment: string;
  editDutyPayment: string;
  amountFor: (name: string) => string;
  addPayment: string;
  updatePayment: string;
  totalDutyPayments: string;
  recipientTotals: string;
  recipientName: string;
  recipientColumn: string;
  shiftDutyPayments: string;
  totalDutyPaymentsRow: string;
  addCustomRecipient: string;
  addRecipient: string;
  newRecipientPlaceholder: string;
  noDutyPaymentsYet: string;
  manageRecipients: string;

  // Paytm
  paytmSubtitle: string;
  paytmCalculator: string;
  nightPaytm: string;
  yesterdayPaytm: string;
  normalPaytmFormula: string;
  extraPaytm: string;
  normalPaytm: string;
  todayPaytm: string;
  calculationBreakdown: string;

  // Outstanding
  outstandingSubtitle: string;
  addOutstanding: string;
  editOutstanding: string;
  totalOutstanding: string;
  noOutstandingYet: string;

  // Expenses
  expensesSubtitle: string;
  addExpense: string;
  editExpense: string;
  category: string;
  description: string;
  optionalNote: string;
  time: string;
  shiftExpenses: string;
  newCategoryPlaceholder: string;
  totalExpenses: string;
  totalExpensesRow: string;
  categoryTotals: string;
  addCustomCategory: string;
  addCategory: string;
  noExpensesYet: string;

  // Denomination
  denominationSubtitleSaved: string;
  denominationSubtitleEnter: string;
  savedBadge: string;
  note: string;
  count: string;
  total: string;
  coins: string;
  totalCashInHand: string;
  expectedCash: string;
  difference: string;

  // Settle & Reports
  shiftSettlement: string;
  settlementSubtitle: string;
  historyBtn: (n: number) => string;
  fuelSalesBreakdown: string;
  accountVehiclesBreakdown: string;
  oilDutyWaterCard: string;
  expensesDutyCard: string;
  finalSalesCalculation: string;
  savedCashDenomination: string;
  fuelSalesLine: string;
  oilSalesLine: string;
  dutyOilSalesLine: string;
  waterSalesLine: string;
  totalGrossSales: string;
  accountCreditLine: string;
  todayPaytmLine: string;
  totalExpensesLine: string;
  dutyPaymentsLine: string;
  netSales: string;
  outstandingLine: string;
  finalNetSales: string;
  expectedCashInHand: string;
  cashTallyExact: string;
  excess: string;
  shortage: string;
  shareOnWhatsApp: string;
  copySummary: string;
  copied: string;
  printSavePdf: string;
  savePhoto: string;
  savingPhoto: string;
  photoSaved: string;
  completeShift: string;
  completeShiftTitle: string;
  completeShiftDesc: string;
  saveAndComplete: string;

  // Settings Page
  settingsSubtitle: string;
  languageTitle: string;
  languageDesc: string;
  displayModeTitle: string;
  displayModeDesc: string;
  autoModeLabel: string;
  autoModeHint: string;
  dayModeLabel: string;
  dayModeHint: string;
  nightModeLabel: string;
  nightModeHint: string;
  currentlyActive: string;
  qrShareTitle: string;
  qrShareCaption: string;
  shareLink: string;
  linkCopied: string;

  // Calculator, Voice Entry & Undo Toast
  calculator: string;
  calculatorDesc: string;
  voiceEntry: string;
  voiceEntryDesc: string;
  deletedToastPrefix: string;
  undo: string;
}

const EN_STRINGS: AppStrings = {
  appTitle: 'FUEL HUB',
  allFeatures: 'All Features',
  autoSaved: 'Auto-saved locally on this device',
  startShift: 'Start Shift',
  quickActions: 'Quick Actions & Settings',
  settings: 'Settings',
  fuelPrice: 'Fuel Price',
  shiftHistory: 'Shift History',
  pumpCountSettings: 'Pump Count Settings',
  noCompletedShifts: 'No completed shifts yet',
  completedShiftsCount: (n) => `${n} completed shift${n === 1 ? '' : 's'}`,

  navHome: 'Home',
  navHomeFull: 'Pump Reading',
  navAccounts: 'Accounts',
  navOil: 'Oil',
  navOilFull: 'Oil & Duty Oil',
  navWater: 'Distilled Water',
  navDutyPayment: 'Duty Payment',
  navPaytm: 'Paytm',
  navOutstanding: 'Outstanding',
  navExpenses: 'Expenses',
  navDenomination: 'Denomination',
  navFuelPrice: 'Fuel Price',
  navSettle: 'Settle',
  navSettleFull: 'Settle & Shift History',
  navSettings: 'Settings',

  save: 'Save',
  update: 'Update',
  cancel: 'Cancel',
  cancelEdit: 'Cancel Edit',
  edit: 'Edit',
  delete: 'Delete',
  confirmDelete: 'Confirm Delete',
  manage: 'Manage',
  done: 'Done',
  clear: 'Clear',
  amount: 'AMOUNT',
  entries: 'ENTRIES',
  shiftEntries: 'SHIFT ENTRIES',
  optional: 'Optional',
  tapToSelect: 'Tap to select',

  petrol: 'Petrol',
  diesel: 'Diesel',
  powerPetrol: 'Power Petrol',
  petrolTotal: 'PETROL TOTAL',
  dieselTotal: 'DIESEL TOTAL',
  powerPetrolTotal: 'POWER PETROL TOTAL',
  totalFuelSales: 'TOTAL FUEL SALES',
  allPumps: 'All Pumps',
  pumpWord: 'Pump',
  openingMeter: 'OPENING METER',
  closingMeter: 'CLOSING METER',
  pricePerL: 'PRICE / L',
  litresSold: 'LITRES SOLD',
  testingMinus5: 'Testing (-5 L)',
  closingLessOpen: 'Closing < Open',
  applyToAll: (p) => `Apply ₹${p} to all`,
  noPumpsConfigured: (f) => `No ${f} pumps configured. Adjust pump count from the menu.`,

  fuelPriceSubtitle: 'Saved rates auto-fill all pump cards and credit accounts',
  todaysFuelRates: "TODAY'S FUEL RATES",
  setFuelPrices: 'SET FUEL PRICES',
  petrolPriceLabel: 'PETROL PRICE / L (₹)',
  dieselPriceLabel: 'DIESEL PRICE / L (₹)',
  powerPetrolPriceLabel: 'POWER PETROL PRICE / L (₹)',
  saveFuelPrices: 'Save Fuel Prices',
  fuelPricesSavedNotice: 'Fuel prices saved permanently & applied to all pumps!',
  autoFetchRatesTitle: 'AUTO-FETCH DAILY ESTIMATE',
  autoFetchRatesBtn: 'Auto-Fetch Latest Rate',
  fetchingRates: 'Fetching...',
  selectCity: 'CITY / REGION',
  confirmAndSaveRates: 'Confirm & Save Rates',

  accountsSubtitle: 'Credit lorry & fleet fuel entries',
  quickAccountEntry: 'QUICK ACCOUNT ENTRY',
  editAccountEntry: 'EDIT ACCOUNT ENTRY',
  savedAccounts: 'SAVED ACCOUNTS',
  selectedAccount: 'Selected Account:',
  noneSelected: 'None',
  vehicleNumber: 'VEHICLE NUMBER',
  litres: 'LITRES',
  fuelType: 'FUEL TYPE',
  pump: 'PUMP',
  pricePerLitre: 'PRICE / LITRE',
  autoFilledOverride: 'Auto-filled, override allowed',
  addEntry: 'ADD ENTRY',
  updateEntry: 'UPDATE ENTRY',
  noTransactionsAccount: 'No transactions for this account in the current shift.',
  totalLitres: 'TOTAL LITRES',
  totalAmount: 'TOTAL AMOUNT',
  totalAccountLitres: 'TOTAL ACCOUNT LITRES',
  totalAccountCredit: 'TOTAL ACCOUNT CREDIT',
  addAccountVehicle: 'ADD ACCOUNT VEHICLE',
  newAccountPlaceholder: 'New account vehicle name',
  addAccount: 'Add Account',
  manageAccounts: 'Manage Accounts',

  oilSubtitle: 'Packaged oil bottles (auto-merges duplicates) & Duty Oil meter',
  addOilSale: 'ADD OIL SALE',
  editOilSale: 'EDIT OIL SALE',
  oilName: 'OIL NAME',
  bottlesSold: 'BOTTLES SOLD',
  pricePerBottle: 'PRICE / BOTTLE',
  addSale: 'Add Sale',
  updateSale: 'Update Sale',
  dutyOilTitle: 'DUTY OIL (LOOSE / METER)',
  dutyOilSubtitle: 'Opening stays saved until shift ends',
  openingReading: 'OPENING READING',
  closingReading: 'CLOSING READING',
  bottlesEntries: 'BOTTLES / ENTRIES',
  totalOilSales: 'TOTAL OIL SALES',
  itemTotals: 'ITEM TOTALS',
  addCustomOilName: 'ADD CUSTOM OIL NAME',
  noOilSalesYet: 'No packaged oil sales recorded in this shift yet.',

  waterSubtitle: 'Separate product sales',
  quantity: 'QUANTITY',
  totalQuantity: 'TOTAL QUANTITY',
  totalWaterSales: 'TOTAL WATER SALES',
  noWaterSalesYet: 'No distilled water sales recorded in this shift yet.',

  dutyPaymentSubtitle: 'Cash & UPI handovers during shift',
  addDutyPayment: 'ADD DUTY PAYMENT',
  editDutyPayment: 'EDIT DUTY PAYMENT',
  amountFor: (name) => `AMOUNT FOR ${name.toUpperCase()} (₹)`,
  addPayment: 'Add Payment',
  updatePayment: 'Update Payment',
  totalDutyPayments: 'TOTAL DUTY PAYMENTS',
  recipientTotals: 'RECIPIENT TOTALS',
  recipientName: 'RECIPIENT / NAME',
  recipientColumn: 'RECIPIENT',
  shiftDutyPayments: 'SHIFT DUTY PAYMENTS',
  totalDutyPaymentsRow: 'Total Duty Payments',
  addCustomRecipient: 'ADD CUSTOM RECIPIENT',
  addRecipient: 'Add Recipient',
  newRecipientPlaceholder: 'New recipient name',
  noDutyPaymentsYet: 'No duty payments recorded in this shift yet.',
  manageRecipients: 'Manage Recipients',

  paytmSubtitle: 'Night Paytm − Yesterday Paytm = Normal + Extra = Today Paytm',
  paytmCalculator: 'PAYTM CALCULATOR',
  nightPaytm: '1. NIGHT PAYTM (₹)',
  yesterdayPaytm: '2. YESTERDAY PAYTM (₹)',
  normalPaytmFormula: '3. NORMAL PAYTM (NIGHT − YESTERDAY)',
  extraPaytm: '4. + ADD EXTRA PAYTM (₹)',
  normalPaytm: 'NORMAL PAYTM',
  todayPaytm: 'TODAY PAYTM',
  calculationBreakdown: 'CALCULATION BREAKDOWN',

  outstandingSubtitle: 'Pending shift balance deducted from Net Sales',
  addOutstanding: 'ADD OUTSTANDING',
  editOutstanding: 'EDIT OUTSTANDING',
  totalOutstanding: 'TOTAL OUTSTANDING',
  noOutstandingYet: 'No outstanding entries recorded in this shift yet.',

  expensesSubtitle: 'Shift petty cash & station expenses',
  addExpense: 'ADD EXPENSE',
  editExpense: 'EDIT EXPENSE',
  category: 'CATEGORY',
  description: 'DESCRIPTION',
  optionalNote: 'Optional note',
  time: 'TIME',
  shiftExpenses: 'SHIFT EXPENSES',
  newCategoryPlaceholder: 'New category',
  totalExpenses: 'TOTAL EXPENSES',
  totalExpensesRow: 'Total Expenses',
  categoryTotals: 'CATEGORY TOTALS',
  addCustomCategory: 'ADD CUSTOM CATEGORY',
  addCategory: 'Add Category',
  noExpensesYet: 'No expenses recorded in this shift yet.',

  denominationSubtitleSaved: 'Saved for current shift',
  denominationSubtitleEnter: 'Enter note counts and coins',
  savedBadge: 'Saved',
  note: 'NOTE',
  count: 'COUNT',
  total: 'TOTAL',
  coins: 'Coins',
  totalCashInHand: 'TOTAL CASH IN HAND',
  expectedCash: 'EXPECTED CASH',
  difference: 'DIFFERENCE',

  shiftSettlement: 'Shift Settlement',
  settlementSubtitle: 'Line-by-line summary, cash tally & shift completion',
  historyBtn: (n) => `History (${n})`,
  fuelSalesBreakdown: 'Fuel Sales Breakdown',
  accountVehiclesBreakdown: 'Account Vehicles Breakdown',
  oilDutyWaterCard: 'Oil, Duty Oil & Distilled Water',
  expensesDutyCard: 'Expenses & Duty Payments',
  finalSalesCalculation: 'Final Sales Calculation',
  savedCashDenomination: 'Saved Cash Denomination',
  fuelSalesLine: 'Fuel Sales',
  oilSalesLine: 'Oil Sales',
  dutyOilSalesLine: 'Duty Oil Sales',
  waterSalesLine: 'Distilled Water Sales',
  totalGrossSales: '= Total Gross Sales',
  accountCreditLine: 'Account Credit',
  todayPaytmLine: 'Today Paytm',
  totalExpensesLine: 'Total Expenses',
  dutyPaymentsLine: 'Duty Payments',
  netSales: '= Net Sales',
  outstandingLine: 'Outstanding',
  finalNetSales: '= FINAL NET SALES',
  expectedCashInHand: 'Expected Cash in Hand',
  cashTallyExact: 'Cash Tally Exact',
  excess: 'Excess',
  shortage: 'Shortage',
  shareOnWhatsApp: 'Share on WhatsApp',
  copySummary: 'Copy Summary',
  copied: 'Copied!',
  printSavePdf: 'Print / Save as PDF',
  savePhoto: 'Save Photo (HD)',
  savingPhoto: 'Saving HD...',
  photoSaved: 'Photo Saved!',
  completeShift: 'Complete Shift',
  completeShiftTitle: 'Complete Current Shift?',
  completeShiftDesc:
    'Saves the full shift report to Shift History and completely resets all active shift data (including Opening & Closing Meters) so the next shift starts clean from scratch.',
  saveAndComplete: 'Save & Complete',

  settingsSubtitle: 'Language, Sunlight/Night display mode & app sharing',
  languageTitle: 'LANGUAGE',
  languageDesc: 'Choose app language (saved on this device)',
  displayModeTitle: 'DISPLAY MODE',
  displayModeDesc: 'Auto switches between Sunlight Day (6 AM–6 PM) and Night Shift Dark (6 PM–6 AM)',
  autoModeLabel: 'Auto (Time-Based)',
  autoModeHint: '6 AM – 6 PM Day • 6 PM – 6 AM Night',
  dayModeLabel: 'Sunlight Day Mode',
  dayModeHint: 'Crisp white cards for bright outdoor sun',
  nightModeLabel: 'Night Shift Dark Mode',
  nightModeHint: 'Deep maroon-charcoal theme to protect eyes',
  currentlyActive: 'Currently active',
  qrShareTitle: 'Share Fuel Hub App (QR Code)',
  qrShareCaption: 'Scan with any phone camera to open & install Fuel Hub instantly',
  shareLink: 'Share Link',
  linkCopied: 'Link Copied!',

  calculator: 'Calculator',
  calculatorDesc: 'Quick math (+, −, ×, ÷, %)',
  voiceEntry: 'Voice Entry',
  voiceEntryDesc: 'Speak in Tamil or English',
  deletedToastPrefix: 'Deleted',
  undo: 'UNDO',
};

const TA_STRINGS: AppStrings = {
  appTitle: 'FUEL HUB',
  allFeatures: 'அனைத்து அம்சங்கள்',
  autoSaved: 'இந்த சாதனத்தில் தானாகச் சேமிக்கப்பட்டது',
  startShift: 'ஷிப்ட் தொடங்கு',
  quickActions: 'விரைவு செயல்கள் & அமைப்புகள்',
  settings: 'அமைப்புகள்',
  fuelPrice: 'எரிபொருள் விலை',
  shiftHistory: 'ஷிப்ட் வரலாறு',
  pumpCountSettings: 'பம்ப் எண்ணிக்கை அமைப்பு',
  noCompletedShifts: 'முடிந்த ஷிப்டுகள் இன்னும் இல்லை',
  completedShiftsCount: (n) => `${n} முடிந்த ஷிப்ட்${n === 1 ? '' : 'ுகள்'}`,

  navHome: 'முகப்பு',
  navHomeFull: 'பம்ப் ரீடிங்',
  navAccounts: 'கடன் கணக்கு',
  navOil: 'ஆயில்',
  navOilFull: 'ஆயில் & ட்யூட்டி ஆயில்',
  navWater: 'வாட்டர் பாட்டில்',
  navDutyPayment: 'ட்யூட்டி பேமெண்ட்',
  navPaytm: 'பேடிஎம்',
  navOutstanding: 'நிலுவை',
  navExpenses: 'செலவுகள்',
  navDenomination: 'பணம் எண்ணிக்கை',
  navFuelPrice: 'எரிபொருள் விலை',
  navSettle: 'கணக்கு முடித்தல்',
  navSettleFull: 'கணக்கு முடித்தல் & வரலாறு',
  navSettings: 'அமைப்புகள்',

  save: 'சேமி',
  update: 'புதுப்பி',
  cancel: 'ரத்து',
  cancelEdit: 'திருத்தம் ரத்து',
  edit: 'திருத்து',
  delete: 'நீக்கு',
  confirmDelete: 'நீக்க உறுதிப்படுத்து',
  manage: 'நிர்வகி',
  done: 'முடிந்தது',
  clear: 'அழி',
  amount: 'தொகை',
  entries: 'பதிவுகள்',
  shiftEntries: 'ஷிப்ட் பதிவுகள்',
  optional: 'விருப்பம் (Optional)',
  tapToSelect: 'தேர்ந்தெடுக்க தொடவும்',

  petrol: 'பெட்ரோல்',
  diesel: 'டீசல்',
  powerPetrol: 'பவர் பெட்ரோல்',
  petrolTotal: 'பெட்ரோல் மொத்தம்',
  dieselTotal: 'டீசல் மொத்தம்',
  powerPetrolTotal: 'பவர் பெட்ரோல் மொத்தம்',
  totalFuelSales: 'மொத்த எரிபொருள் விற்பனை',
  allPumps: 'அனைத்து பம்புகள்',
  pumpWord: 'பம்ப்',
  openingMeter: 'ஆரம்ப மீட்டர்',
  closingMeter: 'இறுதி மீட்டர்',
  pricePerL: 'விலை / லிட்டர்',
  litresSold: 'விற்ற லிட்டர்',
  testingMinus5: 'டெஸ்டிங் (-5 L)',
  closingLessOpen: 'இறுதி < ஆரம்பம்',
  applyToAll: (p) => `₹${p} அனைத்திற்கும் இடு`,
  noPumpsConfigured: (f) => `${f} பம்புகள் இல்லை. அமைப்பில் சேர்க்கவும்.`,

  fuelPriceSubtitle: 'சேமித்த விலை பம்ப் கார்டுகள் & கணக்கில் தானாக நிரப்பும்',
  todaysFuelRates: 'இன்றைய எரிபொருள் விலை',
  setFuelPrices: 'எரிபொருள் விலையை அமை',
  petrolPriceLabel: 'பெட்ரோல் விலை / லிட்டர் (₹)',
  dieselPriceLabel: 'டீசல் விலை / லிட்டர் (₹)',
  powerPetrolPriceLabel: 'பவர் பெட்ரோல் விலை / லிட்டர் (₹)',
  saveFuelPrices: 'விலைகளைச் சேமி',
  fuelPricesSavedNotice: 'விலைகள் நிரந்தரமாக சேமிக்கப்பட்டு அனைத்து பம்புகளிலும் பொருத்தப்பட்டன!',
  autoFetchRatesTitle: 'இன்றைய விலையைத் தானாகப் பெறுக',
  autoFetchRatesBtn: 'சமீபத்திய விலையைப் பெறு',
  fetchingRates: 'பெறுகிறது...',
  selectCity: 'நகரம் / பகுதி',
  confirmAndSaveRates: 'உறுதி செய்து சேமி',

  accountsSubtitle: 'கடன் வண்டி & லாரி எரிபொருள் பதிவுகள்',
  quickAccountEntry: 'விரைவு கடன் கணக்கு பதிவு',
  editAccountEntry: 'கடன் கணக்கு திருத்தம்',
  savedAccounts: 'சேமிக்கப்பட்ட கணக்குகள்',
  selectedAccount: 'தேர்ந்தெடுத்த கணக்கு:',
  noneSelected: 'ஏதுமில்லை',
  vehicleNumber: 'வாகன எண்',
  litres: 'லிட்டர்',
  fuelType: 'எரிபொருள் வகை',
  pump: 'பம்ப்',
  pricePerLitre: 'விலை / லிட்டர்',
  autoFilledOverride: 'தானாக நிரப்பப்பட்டது, மாற்றலாம்',
  addEntry: 'பதிவு சேர்',
  updateEntry: 'பதிவை புதுப்பி',
  noTransactionsAccount: 'இந்த ஷிப்டில் இக்கணக்கிற்கு பதிவுகள் இல்லை.',
  totalLitres: 'மொத்த லிட்டர்',
  totalAmount: 'மொத்த தொகை',
  totalAccountLitres: 'மொத்த கடன் லிட்டர்',
  totalAccountCredit: 'மொத்த கடன் தொகை',
  addAccountVehicle: 'புதிய கணக்கு வாகனம் சேர்',
  newAccountPlaceholder: 'புதிய கணக்கு பெயர்',
  addAccount: 'கணக்கு சேர்',
  manageAccounts: 'கணக்குகளை நிர்வகி',

  oilSubtitle: 'ஆயில் பாட்டில் விற்பனை & ட்யூட்டி ஆயில் மீட்டர்',
  addOilSale: 'ஆயில் விற்பனை சேர்',
  editOilSale: 'ஆயில் விற்பனை திருத்து',
  oilName: 'ஆயில் பெயர்',
  bottlesSold: 'விற்ற பாட்டில்கள்',
  pricePerBottle: 'பாட்டில் விலை',
  addSale: 'விற்பனை சேர்',
  updateSale: 'விற்பனை புதுப்பி',
  dutyOilTitle: 'ட்யூட்டி ஆயில் (லூஸ் / மீட்டர்)',
  dutyOilSubtitle: 'ஆரம்ப ரீடிங் ஷிப்ட் முடியும் வரை சேமிக்கப்படும்',
  openingReading: 'ஆரம்ப ரீடிங்',
  closingReading: 'இறுதி ரீடிங்',
  bottlesEntries: 'பாட்டில்கள் / பதிவுகள்',
  totalOilSales: 'மொத்த ஆயில் விற்பனை',
  itemTotals: 'பொருள் வாரியான மொத்தம்',
  addCustomOilName: 'புதிய ஆயில் பெயர் சேர்',
  noOilSalesYet: 'இந்த ஷிப்டில் ஆயில் பாட்டில் விற்பனை இல்லை.',

  waterSubtitle: 'தனி தயாரிப்பு விற்பனை',
  quantity: 'எண்ணிக்கை',
  totalQuantity: 'மொத்த எண்ணிக்கை',
  totalWaterSales: 'மொத்த வாட்டர் விற்பனை',
  noWaterSalesYet: 'இந்த ஷிப்டில் வாட்டர் பாட்டில் விற்பனை இல்லை.',

  dutyPaymentSubtitle: 'ஷிப்ட் நேர பணம் & UPI ஒப்படைப்பு',
  addDutyPayment: 'ட்யூட்டி பேமெண்ட் சேர்',
  editDutyPayment: 'ட்யூட்டி பேமெண்ட் திருத்து',
  amountFor: (name) => `${name} - தொகை (₹)`,
  addPayment: 'பேமெண்ட் சேர்',
  updatePayment: 'பேமெண்ட் புதுப்பி',
  totalDutyPayments: 'மொத்த ட்யூட்டி பேமெண்ட்',
  recipientTotals: 'பெறுநர் வாரியான மொத்தம்',
  recipientName: 'பெறுநர் / பெயர்',
  recipientColumn: 'பெறுநர்',
  shiftDutyPayments: 'ஷிப்ட் ட்யூட்டி பேமெண்ட்',
  totalDutyPaymentsRow: 'மொத்த ட்யூட்டி பேமெண்ட்',
  addCustomRecipient: 'புதிய பெறுநர் சேர்',
  addRecipient: 'பெறுநர் சேர்',
  newRecipientPlaceholder: 'புதிய பெறுநர் பெயர்',
  noDutyPaymentsYet: 'இந்த ஷிப்டில் ட்யூட்டி பேமெண்ட் இல்லை.',
  manageRecipients: 'பெறுநர்களை நிர்வகி',

  paytmSubtitle: 'இரவு பேடிஎம் − நேற்று பேடிஎம் = சாதாரண + கூடுதல் = இன்றைய பேடிஎம்',
  paytmCalculator: 'பேடிஎம் கணக்கீடு',
  nightPaytm: '1. இரவு பேடிஎம் (₹)',
  yesterdayPaytm: '2. நேற்றைய பேடிஎம் (₹)',
  normalPaytmFormula: '3. சாதாரண பேடிஎம் (இரவு − நேற்று)',
  extraPaytm: '4. + கூடுதல் பேடிஎம் (₹)',
  normalPaytm: 'சாதாரண பேடிஎம்',
  todayPaytm: 'இன்றைய பேடிஎம்',
  calculationBreakdown: 'கணக்கீட்டு விவரம்',

  outstandingSubtitle: 'நிகர விற்பனையில் கழிக்கப்படும் நிலுவை தொகை',
  addOutstanding: 'நிலுவை சேர்',
  editOutstanding: 'நிலுவை திருத்து',
  totalOutstanding: 'மொத்த நிலுவை',
  noOutstandingYet: 'இந்த ஷிப்டில் நிலுவை பதிவுகள் இல்லை.',

  expensesSubtitle: 'ஷிப்ட் சில்லறை மற்றும் நிலைய செலவுகள்',
  addExpense: 'செலவு சேர்',
  editExpense: 'செலவு திருத்து',
  category: 'வகை',
  description: 'விவரம்',
  optionalNote: 'விருப்பக் குறிப்பு',
  time: 'நேரம்',
  shiftExpenses: 'ஷிப்ட் செலவுகள்',
  newCategoryPlaceholder: 'புதிய வகை',
  totalExpenses: 'மொத்த செலவுகள்',
  totalExpensesRow: 'மொத்த செலவுகள்',
  categoryTotals: 'வகை வாரியான மொத்தம்',
  addCustomCategory: 'புதிய செலவு வகை சேர்',
  addCategory: 'வகை சேர்',
  noExpensesYet: 'இந்த ஷிப்டில் செலவுகள் இல்லை.',

  denominationSubtitleSaved: 'இந்த ஷிப்டுக்கு சேமிக்கப்பட்டது',
  denominationSubtitleEnter: 'நோட்டு எண்ணிக்கை மற்றும் நாணயங்களை உள்ளிடவும்',
  savedBadge: 'சேமிக்கப்பட்டது',
  note: 'நோட்டு',
  count: 'எண்ணிக்கை',
  total: 'மொத்தம்',
  coins: 'நாணயங்கள்',
  totalCashInHand: 'கையில் உள்ள மொத்த பணம்',
  expectedCash: 'எதிர்பார்க்கப்படும் பணம்',
  difference: 'வேறுபாடு',

  shiftSettlement: 'கணக்கு முடித்தல்',
  settlementSubtitle: 'வரி வாரியான விவரம், பணம் சரிபார்ப்பு & ஷிப்ட் நிறைவு',
  historyBtn: (n) => `வரலாறு (${n})`,
  fuelSalesBreakdown: 'எரிபொருள் விற்பனை விவரம்',
  accountVehiclesBreakdown: 'கடன் வாகனங்கள் விவரம்',
  oilDutyWaterCard: 'ஆயில், ட்யூட்டி ஆயில் & வாட்டர்',
  expensesDutyCard: 'செலவுகள் & ட்யூட்டி பேமெண்ட்',
  finalSalesCalculation: 'இறுதி விற்பனை கணக்கீடு',
  savedCashDenomination: 'சேமிக்கப்பட்ட பணம் எண்ணிக்கை',
  fuelSalesLine: 'எரிபொருள் விற்பனை',
  oilSalesLine: 'ஆயில் விற்பனை',
  dutyOilSalesLine: 'ட்யூட்டி ஆயில் விற்பனை',
  waterSalesLine: 'வாட்டர் பாட்டில் விற்பனை',
  totalGrossSales: '= மொத்த விற்பனை',
  accountCreditLine: 'கடன் கணக்கு',
  todayPaytmLine: 'இன்றைய பேடிஎம்',
  totalExpensesLine: 'மொத்த செலவுகள்',
  dutyPaymentsLine: 'ட்யூட்டி பேமெண்ட்',
  netSales: '= நிகர விற்பனை',
  outstandingLine: 'நிலுவை',
  finalNetSales: '= இறுதி நிகர விற்பனை',
  expectedCashInHand: 'கையில் இருக்க வேண்டிய பணம்',
  cashTallyExact: 'பணம் சரியாக உள்ளது',
  excess: 'கூடுதல் (Excess)',
  shortage: 'குறைவு (Shortage)',
  shareOnWhatsApp: 'WhatsApp-ல் பகிர்',
  copySummary: 'சுருக்கத்தை நகலெடு',
  copied: 'நகலெடுக்கப்பட்டது!',
  printSavePdf: 'பிரிண்ட் / PDF சேமி',
  savePhoto: 'புகைப்படம் சேமி (HD)',
  savingPhoto: 'சேமிக்கிறது...',
  photoSaved: 'சேமிக்கப்பட்டது!',
  completeShift: 'ஷிப்டை முடி',
  completeShiftTitle: 'தற்போதைய ஷிப்டை முடிக்கவா?',
  completeShiftDesc:
    'முழு அறிக்கையும் ஷிப்ட் வரலாற்றில் சேமிக்கப்பட்டு, ஆரம்ப & இறுதி மீட்டர்கள் உட்பட அனைத்து பதிவுகளும் அடுத்த ஷிப்டுக்காக புதிதாக மீட்டமைக்கப்படும்.',
  saveAndComplete: 'சேமித்து முடி',

  settingsSubtitle: 'மொழி, பகல்/இரவு காட்சி & செயலி பகிர்வு',
  languageTitle: 'மொழி (LANGUAGE)',
  languageDesc: 'செயலி மொழியைத் தேர்ந்தெடுக்கவும் (சாதனத்தில் சேமிக்கப்படும்)',
  displayModeTitle: 'காட்சி முறை (DISPLAY MODE)',
  displayModeDesc: 'காலை 6–மாலை 6 சூரிய ஒளி பகல் முறை, மாலை 6–காலை 6 இரவு ஷிப்ட் கருப்பு முறை',
  autoModeLabel: 'தானியங்கி (நேர அடிப்படையில்)',
  autoModeHint: 'காலை 6 – மாலை 6 பகல் • மாலை 6 – காலை 6 இரவு',
  dayModeLabel: 'சூரிய ஒளி பகல் முறை',
  dayModeHint: 'வெளியில் வெயிலில் தெளிவாகத் தெரியும் வெள்ளை கார்டுகள்',
  nightModeLabel: 'இரவு ஷிப்ட் கருப்பு முறை',
  nightModeHint: 'இரவில் கண்களுக்கு இதமான அடர் மெரூன்-கருப்பு காட்சி',
  currentlyActive: 'தற்போது செயலில்',
  qrShareTitle: 'Fuel Hub செயலியைப் பகிர் (QR Code)',
  qrShareCaption: 'உடனடியாகத் திறந்து நிறுவ எந்த போன் கேமராவாலும் ஸ்கேன் செய்யவும்',
  shareLink: 'லிங்க் பகிர்',
  linkCopied: 'லிங்க் நகலெடுக்கப்பட்டது!',

  calculator: 'கால்குலேட்டர்',
  calculatorDesc: 'உடனடி கணித கணக்கீடு',
  voiceEntry: 'குரல் பதிவு (Voice)',
  voiceEntryDesc: 'தமிழ் அல்லது ஆங்கிலத்தில் பேசுங்கள்',
  deletedToastPrefix: 'நீக்கப்பட்டது',
  undo: 'மீட்டெடு',
};

export function getStrings(language: AppLanguage): AppStrings {
  return language === 'ta' ? TA_STRINGS : EN_STRINGS;
}
