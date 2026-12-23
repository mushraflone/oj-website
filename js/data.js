/**
 * OJ — Orb Nexus JobNst
 * Canonical Company Identity, Expansion Phases, Hierarchy, Departments, & Meeting Templates.
 * Zero fake employees, financials, assets, expenses, or invoices.
 */
window.OJ_DATA = {
  company: {
    name: 'OJ',
    fullName: 'Orb Nexus JobNst',
    concept: 'Global Network Which provides an employment like of NST feel of home, soft and smooth.',
    vision: 'How we take a rupee notes from the whole populatuion of the world',
    whatsappNumber: '6005753920',
    whatsappCountryCode: '91',
    currency: '₹',
    workingStructure: [
      'A main office of OJ in every State.',
      'Under District Manager.',
      'All departments run under district structure.',
      'Main head office in district.',
      'Business Development Department subdepartments include office setup or shop etc. as per regional/area business improvement plan.'
    ]
  },

  phases: [
    {
      code: 'PHASE 1',
      title: 'PHASE 1 – Beginning of the setup',
      items: ['Planning', 'Execution of small units', 'Base infrastructures']
    },
    {
      code: 'PHASE 2',
      title: 'PHASE 2 – 2029',
      items: ['Automate and New projects establishment', 'Separate route in District.', 'Registration etc', 'Employees establishment']
    },
    {
      code: 'PHASE 3',
      title: 'PHASE 3 – District coverage',
      items: ['Target the small city or the states and open the branches as per the market research', 'Follow the same pattern as in phase 2']
    },
    {
      code: 'PHASE 4',
      title: 'PHASE 4 – State Coverage',
      items: [
        'Find cities where the product are costly which cheap in other state',
        'Make own product Brand',
        'Target small Districts where is low Competition',
        'Target and achieve the business setup',
        'Part 1 – Find states where we can easily start our business',
        'Part 2 – Establishment',
        'Part 3 – Diversify'
      ]
    },
    {
      code: 'PHASE 5',
      title: 'PHASE 5 – Nation coverage',
      items: [
        'Same as state',
        'Part 1 – Find Countries where we can easily start our business',
        'Part 2 – Business small unit setup related to the market research same as in state coverage method',
        'Part 3 – Business diversify'
      ]
    }
  ],

  hierarchy: [
    { level: 0, code: 'FOUNDER', name: 'Founder', scope: 'Global' },
    { level: 1, code: 'CHIEF_DIRECTOR', name: '1. Head: Chief Director', scope: 'Global' },
    { level: 2, code: 'REGION_HEAD', name: '2. Region Head Director', scope: 'Region' },
    { level: 3, code: 'GENERAL_MANAGER', name: '3. General Manager', scope: 'Region' },
    { level: 4, code: 'STATE_MANAGER', name: '4. State Manager', scope: 'State' },
    { level: 5, code: 'DISTRICT_MANAGER', name: '5. District Manager', scope: 'District' },
    { level: 6, code: 'HOD', name: '6. HOD', scope: 'Department' },
    { level: 7, code: 'SUB_DEPT_MANAGER', name: '7. Sub Dept Manager', scope: 'Subdepartment' },
    { level: 8, code: 'STAFF', name: 'General Staff', scope: 'Assigned' }
  ],

  meetingTemplates: {
    'Departmental Meeting': {
      frequency: 'Monthly',
      participants: 'HOD and respective subdepartment managers',
      agenda: [
        "Review previous month's work",
        'Completed and pending tasks',
        'Targets/performance',
        'Problems and solutions',
        "Next month's targets",
        'Departmental progress reports'
      ]
    },
    'DM Management Meeting': {
      frequency: 'Quarterly',
      participants: 'DM and all Department Managers (HODs)',
      agenda: [
        'Departmental performance',
        'Reports',
        'Financial position/business growth',
        'Interdepartmental issues',
        'Ongoing projects',
        'Management decisions',
        'Quarterly targets'
      ]
    },
    'State Management Meeting': {
      frequency: 'Quarterly',
      participants: 'State Manager and DM',
      agenda: [
        'State operations',
        'District performance',
        'Challenges/solutions',
        'Business expansion',
        'Resource allocation',
        'State targets'
      ]
    },
    'AGM': {
      frequency: 'Annually',
      participants: 'State Manager, DM, all HODs and senior management',
      agenda: [
        'Annual performance',
        'Financial/operational audit',
        'Achievements/failures',
        'Annual budget',
        'Restructuring',
        'Annual goals/expansion',
        "Next year's roadmap"
      ]
    }
  },

  commonMeetingProtocol: [
    'Prepare agenda before every meeting.',
    'Record attendance.',
    'Maintain official meeting minutes.',
    'Review previous meeting decisions.',
    'Assign responsibilities and deadlines.',
    'Prepare action-taken report.',
    'Maintain official meeting register.'
  ],

  driveFolders: [
    'Website Assets',
    'Website Assets/Company Logo',
    'Website Assets/Homepage Images',
    'Website Assets/Department Images',
    'Website Assets/Service Images',
    'Website Assets/Gallery',
    'Employee Records',
    'Asset Purchase Records',
    'Expenses Records',
    'Invoices',
    'Invoices/January',
    'Invoices/February',
    'Invoices/March',
    'Department Files',
    'Meeting Records',
    'Reports',
    'Backup'
  ],

  defaultDepartments: [
    { id: 'DEPT-RD', name: 'Research & Development (R&D)', group: 'Central Administrative', description: 'Research new business opportunities, develop innovative ideas, products and services, and study market trends and competitors.', hodResponsibilities: 'Research new business opportunities.\nDevelop innovative ideas, products and services.\nStudy market trends and competitors.' },
    { id: 'DEPT-HR', name: 'Human Resources (HR)', group: 'Central Administrative', description: 'Recruitment and employee management, staff training and performance evaluation, attendance and workforce planning.', hodResponsibilities: 'Recruitment and employee management.\nStaff training and performance evaluation.\nAttendance and workforce planning.' },
    { id: 'DEPT-FIN', name: 'Finance & Accounts', group: 'Central Administrative', description: 'Income and expense management, budgeting, accounting, financial planning, taxation and financial reporting.', hodResponsibilities: 'Income and expense management.\nBudgeting, accounting and financial planning.\nTaxation and financial reporting.' },
    { id: 'DEPT-LEGAL', name: 'Legal & Compliance', group: 'Central Administrative', description: 'Business registrations and licences, agreements and legal documentation, regulatory compliance, legal representation, case handling and related work at courts and other legal authorities.', hodResponsibilities: 'Business registrations and licences.\nAgreements and legal documentation.\nRegulatory compliance.\nLegal representation, case handling and related work at courts and other legal authorities.' },
    { id: 'DEPT-QA', name: 'Quality Assurance (QA)', group: 'Central Administrative', description: 'Maintain service and product quality, inspect work and identify defects, and establish quality standards.', hodResponsibilities: 'Maintain service and product quality.\nInspect work and identify defects.\nEstablish quality standards.' },
    { id: 'DEPT-AUDIT', name: 'Audit & Risk Management', group: 'Central Administrative', description: 'Internal financial and operational audits, identify business risks, monitor fraud prevention and internal controls.', hodResponsibilities: 'Internal financial and operational audits.\nIdentify business risks.\nMonitor fraud prevention and internal controls.' },
    { id: 'DEPT-PROMO', name: 'Business Promotion Department', group: 'Business Operations', description: 'Marketing, public relations, sales acquisition, brand promotion, and promotion analysis.', hodResponsibilities: 'Coordinate marketing, PR, sales, creative promotion, and campaign analytics across OJ units.' },
    { id: 'DEPT-NST', name: 'NST Department', group: 'Business Operations', description: 'Site supervision, residential, hospitality, lifestyle, and regional hub businesses. Business names may differ by region except OJ Home, which retains the same name worldwide.', hodResponsibilities: 'Site supervision.\nMaterial and labour management.\nProject execution and progress monitoring.\nCoordination between all subdepartments.' },
    { id: 'DEPT-ROUTE', name: 'Route Department', group: 'Business Operations', description: 'Management of transportation, vehicle operations, travel services, logistics, rental services and mobility-related businesses.', hodResponsibilities: 'Overall supervision of the department.\nCoordination with Subdepartment Managers.\nTransport and vehicle management.\nRoute planning and logistics.\nMonitoring business operations and performance.\nProject execution and development.' },
    { id: 'DEPT-NOURISH', name: 'Nourish Department', group: 'Business Operations', description: 'Management of food-related businesses, agricultural products, food production, restaurant operations, supply and distribution networks.', hodResponsibilities: 'Overall supervision of the department.\nCoordination with Subdepartment Managers.\nFood product procurement and sales management.\nDevelopment of food businesses and supply networks.\nMonitoring operations, orders and deliveries.\nBusiness expansion and performance evaluation.' },
    { id: 'DEPT-WEAR', name: 'Wear Department', group: 'Business Operations', description: 'Clothing, apparel and related products. Initial model: purchase stock/products from suppliers and wholesalers and sell to local Kiryana/general stores and other local retailers.', hodResponsibilities: 'Purchase stock/products from suppliers and wholesalers.\nSell to local Kiryana/general stores and other local retailers.\nManage categories: Shoes, Socks, Clothing, Other apparel and related products.' },
    { id: 'DEPT-TRADING', name: 'Trading Department', group: 'Business Operations', description: 'Management of financial markets, online trading, investments and digital asset-related activities, subject to applicable laws and regulations.', hodResponsibilities: 'Overall supervision of the department.\nResearch and analysis of financial markets.\nRisk management and trading strategies.\nMonitoring market trends and performance.\nEnsuring regulatory and legal compliance.' },
    { id: 'DEPT-ART', name: 'Art & Visual Production Department', group: 'Business Operations', description: 'Development and execution of modern art, visual creativity, printing, photography, filmmaking and digital content production.', hodResponsibilities: 'Overall supervision of the department.\nCoordination with Subdepartment Managers.\nManagement of creative projects and productions.\nMaintaining creative and production quality.\nMonitoring project execution and delivery.' },
    { id: 'DEPT-BD', name: 'Business Development Department', group: 'Other Departments', description: '', hodResponsibilities: '' },
    { id: 'DEPT-POLISH', name: 'Polish Department', group: 'Other Departments', description: '', hodResponsibilities: '' },
    { id: 'DEPT-VR', name: 'VR Department', group: 'Other Departments', description: '', hodResponsibilities: '' }
  ],

  defaultSubdepartments: [
    { id: 'SUB-MKT', departmentId: 'DEPT-PROMO', departmentName: 'Business Promotion Department', name: 'Marketing & Advertising', area: '', description: 'Online and offline marketing. Social media campaigns and advertisements. Brand awareness and promotion.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-PR', departmentId: 'DEPT-PROMO', departmentName: 'Business Promotion Department', name: 'Public Relations & Outreach', area: '', description: 'Public relations and networking. Organisational collaborations. Promotional partnerships.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-SALES', departmentId: 'DEPT-PROMO', departmentName: 'Business Promotion Department', name: 'Sales & Customer Acquisition', area: '', description: 'Customer attraction and lead generation. Sales promotion and campaigns. Customer conversion and business growth.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-BRAND', departmentId: 'DEPT-PROMO', departmentName: 'Business Promotion Department', name: 'Brand & Creative Promotion', area: '', description: 'Brand identity management. Promotional content and materials. Coordination with Art & Visual Production.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-PANA', departmentId: 'DEPT-PROMO', departmentName: 'Business Promotion Department', name: 'Promotion Analysis', area: '', description: 'Monitor campaign performance. Evaluate promotional results. Prepare promotion reports.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-KUH', departmentId: 'DEPT-NST', departmentName: 'NST Department', name: 'OJ Khandar Utsav Hub', area: 'Jammu & Kashmir', description: 'Regional hub under NST Department operating in Jammu & Kashmir.', isFeatured: true, featuredOrder: 1 },
    { id: 'SUB-HOME', departmentId: 'DEPT-NST', departmentName: 'NST Department', name: 'OJ Home', area: 'Global', description: 'Global business identity. Same name worldwide.', isFeatured: true, featuredOrder: 2 },
    { id: 'SUB-RE', departmentId: 'DEPT-NST', departmentName: 'NST Department', name: 'OJ Real Estate', area: '', description: 'Property development and management.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-APT', departmentId: 'DEPT-NST', departmentName: 'NST Department', name: 'OJ Apartments', area: '', description: 'Residential and rental accommodation.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-NURS', departmentId: 'DEPT-NST', departmentName: 'NST Department', name: 'OJ Nursery', area: '', description: 'Plants, gardening and nursery operations.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-LAUNDRY', departmentId: 'DEPT-NST', departmentName: 'NST Department', name: 'OJ Laundry', area: '', description: 'Laundry, washing and cleaning services.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-TRAVEL', departmentId: 'DEPT-NST', departmentName: 'NST Department', name: 'OJ Travel and Adventure', area: '', description: 'Travel and adventure operations under NST Department.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-COORD', departmentId: 'DEPT-ROUTE', departmentName: 'Route Department', name: 'OJ Coordination to Others', area: '', description: 'Vehicle and equipment hiring services. Providing products and assets on monthly rental. Managing rental agreements and customer coordination. Transportation and logistics coordination.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-MOTO', departmentId: 'DEPT-ROUTE', departmentName: 'Route Department', name: 'OJ Moto Care', area: '', description: 'Service Station: Vehicle washing, cleaning and servicing. Repair & Maintenance: Vehicle repairing, mechanical and electrical work. Product Manufacturing: Manufacturing of vehicle-related products, accessories and equipment.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-BOOK', departmentId: 'DEPT-ROUTE', departmentName: 'Route Department', name: 'OJ Bookings', area: '', description: 'Car booking services. Load carriage booking. Other transportation and booking services through the OJ Application.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-AGRO', departmentId: 'DEPT-NOURISH', departmentName: 'Nourish Department', name: 'OJ Agro', area: '', description: 'Agricultural setup and development. Procurement of agricultural products from farmers. Processing, packaging and storage. Marketing, purchasing and selling of agricultural products. Farmer and distributor networking.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-ARAB', departmentId: 'DEPT-NOURISH', departmentName: 'Nourish Department', name: 'OJ Arabian Nights', area: '', description: 'Establishment of Arabian-themed restaurants. Restaurant management and food services. Arabian cuisine and hospitality. Dine-in, takeaway and food delivery services.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-TIFFIN', departmentId: 'DEPT-NOURISH', departmentName: 'Nourish Department', name: 'OJ Tiffin', area: '', description: 'Food supply to government departments, schools, hotels and local customers. Connects customers with registered local restaurants through a dedicated application. Earns a commission of ₹20 per order, separately from management and delivery charges.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-WHOLE', departmentId: 'DEPT-NOURISH', departmentName: 'Nourish Department', name: 'OJ Wholesales', area: '', description: 'Wholesale purchasing and selling of food products. Bulk supply to retailers, hotels and businesses. Supplier and distributor networking. Storage, inventory and distribution management.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-FARM', departmentId: 'DEPT-NOURISH', departmentName: 'Nourish Department', name: 'OJ Farming', area: '', description: 'Establishment and management of farming units. Crop cultivation and agricultural production. Livestock and related farming activities. Modern farming techniques and production development.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-CRYPTO', departmentId: 'DEPT-TRADING', departmentName: 'Trading Department', name: 'OJ Cryptocurrency', area: '', description: 'Cryptocurrency market research. Digital asset analysis. Blockchain technology research. Crypto trading activities, subject to applicable regulations.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-SHARE', departmentId: 'DEPT-TRADING', departmentName: 'Trading Department', name: 'OJ Share Market', area: '', description: 'Stock market research and analysis. Equity and share market trading. Portfolio monitoring. Investment research.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-OTRADE', departmentId: 'DEPT-TRADING', departmentName: 'Trading Department', name: 'OJ Online Trading', area: '', description: 'Online trading operations. Commodity and currency market research. Trading platform research. Trading strategy development and performance monitoring.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-PRINT', departmentId: 'DEPT-ART', departmentName: 'Art & Visual Production Department', name: 'OJ Print Studio', area: '', description: 'Digital and commercial printing. Banners, flex, posters and brochures. Designing and printing of business materials. Customized printing and creative artwork.', isFeatured: true, featuredOrder: 3 },
    { id: 'SUB-PHOTO', departmentId: 'DEPT-ART', departmentName: 'Art & Visual Production Department', name: 'OJ Photo & Filmography', area: '', description: 'Photography and cinematography. Wedding and event coverage. Commercial and product shoots. Film production and video documentation.', isFeatured: false, featuredOrder: 99 },
    { id: 'SUB-CONT', departmentId: 'DEPT-ART', departmentName: 'Art & Visual Production Department', name: 'OJ Content Creation', area: '', description: 'Social media content creation. Graphic design and digital artwork. Reels, shorts and promotional videos. Creative campaigns and digital storytelling.', isFeatured: false, featuredOrder: 99 }
  ],

  defaultAssetCategories: [
    { 'Category Code': 'COMP', 'Category Name': 'Computers & IT Equipment', 'ID Prefix': 'OJ-COMP', 'Next Serial': 1, 'Description': 'Laptops, desktops, printers, networking gear', 'Status': 'Active' },
    { 'Category Code': 'FURN', 'Category Name': 'Furniture & Fixtures', 'ID Prefix': 'OJ-FURN', 'Next Serial': 1, 'Description': 'Office desks, chairs, racks, counters', 'Status': 'Active' },
    { 'Category Code': 'VEH', 'Category Name': 'Vehicles & Transport', 'ID Prefix': 'OJ-VEH', 'Next Serial': 1, 'Description': 'Company cars, load carriers, two-wheelers', 'Status': 'Active' },
    { 'Category Code': 'MACH', 'Category Name': 'Machinery & Tools', 'ID Prefix': 'OJ-MACH', 'Next Serial': 1, 'Description': 'Workshop, printing, farming and service equipment', 'Status': 'Active' },
    { 'Category Code': 'ELEC', 'Category Name': 'Electrical & Appliances', 'ID Prefix': 'OJ-ELEC', 'Next Serial': 1, 'Description': 'Lighting, fans, UPS, inverters, kitchen gear', 'Status': 'Active' },
    { 'Category Code': 'GEN', 'Category Name': 'General Assets', 'ID Prefix': 'OJ-GEN', 'Next Serial': 1, 'Description': 'Other tangible business assets', 'Status': 'Active' }
  ],

  defaultModules: [
    { 'Module Key': 'overview', 'Label': 'Overview', 'Icon': '📊', 'Group': 'Core', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 1 },
    { 'Module Key': 'departments', 'Label': 'Departments', 'Icon': '🏢', 'Group': 'Organisation', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 2 },
    { 'Module Key': 'subdepartments', 'Label': 'Subdepartments', 'Icon': '🌿', 'Group': 'Organisation', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 3 },
    { 'Module Key': 'employees', 'Label': 'Employees', 'Icon': '👥', 'Group': 'People', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 4 },
    { 'Module Key': 'employee_access', 'Label': 'Employee Access', 'Icon': '🔐', 'Group': 'People', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 5 },
    { 'Module Key': 'employees_records', 'Label': 'Employees Records', 'Icon': '🗂️', 'Group': 'Records', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 6 },
    { 'Module Key': 'assets', 'Label': 'Asset Purchase Records', 'Icon': '📦', 'Group': 'Operations', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 7 },
    { 'Module Key': 'expenses', 'Label': 'Expenses Records', 'Icon': '💸', 'Group': 'Operations', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 8 },
    { 'Module Key': 'invoices', 'Label': 'Invoices', 'Icon': '🧾', 'Group': 'Finance', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 9 },
    { 'Module Key': 'bookings', 'Label': 'Bookings / Orders', 'Icon': '📋', 'Group': 'Operations', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 10 },
    { 'Module Key': 'stock_movements', 'Label': 'Stock Movements', 'Icon': '🔄', 'Group': 'Operations', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 11 },
    { 'Module Key': 'messages', 'Label': 'Customer Messages', 'Icon': '💬', 'Group': 'Operations', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 12 },
    { 'Module Key': 'finance', 'Label': 'Finance & Accounts', 'Icon': '🏦', 'Group': 'Finance', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 13 },
    { 'Module Key': 'meetings', 'Label': 'Meetings', 'Icon': '📅', 'Group': 'Governance', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 14 },
    { 'Module Key': 'coordination', 'Label': 'Coordination', 'Icon': '🔗', 'Group': 'Governance', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 15 },
    { 'Module Key': 'reports', 'Label': 'Reports', 'Icon': '📈', 'Group': 'Governance', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 16 },
    { 'Module Key': 'website', 'Label': 'Catalog & Posts', 'Icon': '🌐', 'Group': 'Platform', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 17 },
    { 'Module Key': 'drive', 'Label': 'Drive Management', 'Icon': '☁️', 'Group': 'Platform', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 18 },
    { 'Module Key': 'settings', 'Label': 'Settings', 'Icon': '⚙️', 'Group': 'Platform', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 19 },
    { 'Module Key': 'audit_logs', 'Label': 'Audit Logs', 'Icon': '📜', 'Group': 'Platform', 'Route Type': 'internal', 'Target URL': '', 'Is System': 'TRUE', 'Is Active': 'TRUE', 'Sort Order': 20 }
  ],

  months: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
};
