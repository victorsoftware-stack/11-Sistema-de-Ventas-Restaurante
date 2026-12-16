export type Locale = 'es' | 'en';
export type ThemeMode = 'day' | 'night';
export type TypographyMode = 'sans' | 'serif' | 'mono';

export interface Translations {
  common: {
    brandSubtitle: string;
    dayMode: string;
    nightMode: string;
    language: string;
    typography: string;
    fontSans: string;
    fontSerif: string;
    fontMono: string;
    logout: string;
    loggingOut: string;
    refresh: string;
    cancel: string;
    save: string;
    done: string;
    close: string;
    searchPlaceholder: string;
    optional: string;
    copCurrency: string;
  };
  roles: {
    ADMIN: string;
    CASHIER: string;
    WAITER: string;
    ADMIN_DESC: string;
    CASHIER_DESC: string;
    WAITER_DESC: string;
  };
  nav: {
    pos: string;
    posShort: string;
    tables: string;
    tablesShort: string;
    kitchen: string;
    kitchenShort: string;
    history: string;
    historyShort: string;
    reports: string;
    reportsShort: string;
    menuAdmin: string;
    menuAdminShort: string;
    users: string;
    usersShort: string;
    menuTitle: string;
  };
  login: {
    badge: string;
    heroTitle: string;
    heroDesc: string;
    title: string;
    subtitle: string;
    emailLabel: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    submit: string;
    submitting: string;
    demoHeading: string;
    loadDemo: string;
    demoPasswordLabel: string;
    connectionError: string;
    invalidCreds: string;
  };
  pos: {
    title: string;
    subtitle: string;
    searchLabel: string;
    allCategories: string;
    noResults: string;
    featured: string;
    soldOut: string;
    add: string;
    currentOrder: string;
    productSingular: string;
    productPlural: string;
    viewOrder: string;
    dineIn: string;
    takeout: string;
    delivery: string;
    selectTable: string;
    customerPlaceholder: string;
    emptyCartTitle: string;
    emptyCartDesc: string;
    kitchenNotePlaceholder: string;
    each: string;
    tipLabel: string;
    discountLabel: string;
    subtotal: string;
    discount: string;
    tax: string;
    tip: string;
    totalCop: string;
    sendToKitchen: string;
    payNow: string;
    chargeTitle: string;
    free: string;
    occupied: string;
    reserved: string;
    selectTableError: string;
    orderSentToast: string;
    orderPaidToast: string;
  };
  payment: {
    subtitle: string;
    totalToCharge: string;
    cash: string;
    cashSub: string;
    card: string;
    cardSub: string;
    nequi: string;
    nequiSub: string;
    transfer: string;
    transferSub: string;
    cashReceivedLabel: string;
    exact: string;
    missingAmount: string;
    change: string;
    confirmPay: string;
    processing: string;
  };
  receipt: {
    title: string;
    taxId: string;
    address: string;
    orderLabel: string;
    mode: string;
    status: string;
    table: string;
    customer: string;
    servedBy: string;
    payment: string;
    qtyProduct: string;
    total: string;
    note: string;
    subtotal: string;
    discount: string;
    tax: string;
    tip: string;
    received: string;
    change: string;
    footer: string;
    print: string;
  };
  tables: {
    title: string;
    subtitle: string;
    refreshBtn: string;
    free: string;
    occupied: string;
    reserved: string;
    allZones: string;
    capacity: string;
    people: string;
    customer: string;
    noActiveOrder: string;
    takeOrder: string;
    charge: string;
    paidToast: string;
  };
  kitchen: {
    title: string;
    activeOrders: string;
    refreshBtn: string;
    pending: string;
    preparing: string;
    ready: string;
    emptyStage: string;
    customer: string;
    note: string;
    startPrep: string;
    markReady: string;
    charge: string;
  };
  history: {
    title: string;
    subtitle: string;
    all: string;
    active: string;
    paid: string;
    cancelled: string;
    searchPlaceholder: string;
    empty: string;
    servedBy: string;
    customer: string;
    ticket: string;
    charge: string;
    cancelOrder: string;
    cancelReason: string;
  };
  reports: {
    title: string;
    subtitle: string;
    totalRevenue: string;
    paidInvoices: string;
    avgTicket: string;
    netSubtotal: string;
    taxAndTips: string;
    inKitchen: string;
    activeTables: string;
    byPaymentMethod: string;
    noPaidSales: string;
    byCategory: string;
    noCategoryData: string;
    units: string;
    topProducts: string;
    dish: string;
    revenueCop: string;
    auditTitle: string;
    adminOnly: string;
    noAuditLogs: string;
  };
  menuAdmin: {
    title: string;
    subtitle: string;
    newDish: string;
    available: string;
    soldOut: string;
    save: string;
    modalTitle: string;
    sku: string;
    priceCop: string;
    dishName: string;
    description: string;
    category: string;
    photo: string;
    creating: string;
    createDish: string;
  };
  usersAdmin: {
    title: string;
    subtitle: string;
    newStaff: string;
    yourAccount: string;
    active: string;
    inactive: string;
    deactivate: string;
    reactivate: string;
    modalTitle: string;
    fullName: string;
    email: string;
    password: string;
    role: string;
    creating: string;
    createAccount: string;
  };
}

export const DICTIONARY: Record<Locale, Translations> = {
  es: {
    common: {
      brandSubtitle: 'POS Colombia · COP',
      dayMode: 'Diurno',
      nightMode: 'Nocturno',
      language: 'Idioma',
      typography: 'Tipografía',
      fontSans: 'Moderna',
      fontSerif: 'Editorial',
      fontMono: 'Técnica',
      logout: 'Cerrar sesión',
      loggingOut: 'Cerrando sesión...',
      refresh: 'Actualizar',
      cancel: 'Cancelar',
      save: 'Guardar',
      done: 'Listo',
      close: 'Cerrar',
      searchPlaceholder: 'Buscar plato, bebida o SKU...',
      optional: 'opcional',
      copCurrency: 'COP',
    },
    roles: {
      ADMIN: 'Administrador',
      CASHIER: 'Cajero',
      WAITER: 'Mesero',
      ADMIN_DESC: 'Control total: POS, caja, menú, usuarios, reportes y auditoría',
      CASHIER_DESC: 'Toma de pedidos, cobro en caja, cierre de mesas y reportes',
      WAITER_DESC: 'Toma de comandas en mesa, envío a cocina y estado de mesas',
    },
    nav: {
      pos: 'Punto de Venta',
      posShort: 'POS',
      tables: 'Salón & Mesas',
      tablesShort: 'Mesas',
      kitchen: 'Cocina (KDS)',
      kitchenShort: 'Cocina',
      history: 'Historial & Tickets',
      historyShort: 'Ventas',
      reports: 'Reportes COP',
      reportsShort: 'Reportes',
      menuAdmin: 'Gestión de Menú',
      menuAdminShort: 'Menú',
      users: 'Personal & Roles',
      usersShort: 'Equipo',
      menuTitle: 'Menú BT Restaurant',
    },
    login: {
      badge: 'Control por Roles RBAC & Seguridad OWASP',
      heroTitle:
        'Gestiona salón, cocina y caja en tiempo real desde cualquier dispositivo.',
      heroDesc:
        'Precios reales en pesos colombianos con Impoconsumo (8%), propina voluntaria, pagos en efectivo, tarjeta o Nequi/Daviplata y respaldo instantáneo en Neon Postgres.',
      title: 'Iniciar sesión',
      subtitle: 'Ingresa con tu cuenta de Administrador, Cajero o Mesero.',
      emailLabel: 'Correo electrónico',
      passwordLabel: 'Contraseña',
      passwordPlaceholder: 'Ingresa tu contraseña',
      submit: 'Ingresar a BT Restaurant',
      submitting: 'Verificando acceso...',
      demoHeading: 'Acceso rápido por rol (Cuentas de demostración)',
      loadDemo: 'Cargar',
      demoPasswordLabel: 'Contraseña demo para los 3 roles:',
      connectionError: 'No fue posible conectar con el servidor.',
      invalidCreds: 'Credenciales inválidas.',
    },
    pos: {
      title: 'Punto de Venta · BT Restaurant',
      subtitle: 'Selecciona platillos con precios reales en COP · Impoconsumo 8%',
      searchLabel: 'Buscar platillos en el menú',
      allCategories: 'Todos',
      noResults: 'No encontramos platillos que coincidan con',
      featured: 'Favorito',
      soldOut: 'Agotado',
      add: 'Agregar',
      currentOrder: 'Comanda Actual',
      productSingular: 'producto',
      productPlural: 'productos',
      viewOrder: 'Ver Comanda',
      dineIn: 'Mesa',
      takeout: 'Llevar',
      delivery: 'Domicilio',
      selectTable: 'Seleccionar mesa',
      customerPlaceholder: 'Nombre del cliente (opcional)',
      emptyCartTitle: 'Tu comanda está vacía',
      emptyCartDesc:
        'Toca cualquier platillo del menú para agregarlo al pedido.',
      kitchenNotePlaceholder: 'Nota cocina (ej. sin cebolla)',
      each: 'c/u',
      tipLabel: 'Propina voluntaria:',
      discountLabel: 'Descuento (COP):',
      subtotal: 'Subtotal',
      discount: 'Descuento',
      tax: 'Impoconsumo (8%)',
      tip: 'Propina',
      totalCop: 'Total COP',
      sendToKitchen: 'Enviar a Cocina',
      payNow: 'Cobrar Ahora',
      chargeTitle: 'Cobrar Orden en Caja',
      free: 'Libre',
      occupied: 'Ocupada',
      reserved: 'Reservada',
      selectTableError: 'Selecciona una mesa antes de registrar el pedido.',
      orderSentToast: 'enviada a cocina',
      orderPaidToast: 'cobrada con éxito.',
    },
    payment: {
      subtitle: 'Confirma el medio de pago en pesos colombianos',
      totalToCharge: 'Total a Cobrar',
      cash: 'Efectivo',
      cashSub: 'Billetes COP',
      card: 'Tarjeta',
      cardSub: 'Débito / Crédito',
      nequi: 'Nequi / Daviplata',
      nequiSub: 'QR instantáneo',
      transfer: 'Transferencia',
      transferSub: 'PSE / Bancolombia',
      cashReceivedLabel: 'Monto recibido en efectivo (COP)',
      exact: 'Exacto',
      missingAmount: 'Falta por cubrir:',
      change: 'Cambio / Vueltas:',
      confirmPay: 'Confirmar Pago',
      processing: 'Registrando pago...',
    },
    receipt: {
      title: 'Comprobante',
      taxId: 'NIT 901.842.510-3 · Régimen Común',
      address: 'Cra 15 # 85-42 · Colombia · Tel (601) 555-0192',
      orderLabel: 'Orden',
      mode: 'Modalidad',
      status: 'Estado',
      table: 'Mesa',
      customer: 'Cliente',
      servedBy: 'Atendió',
      payment: 'Pago',
      qtyProduct: 'Cant / Producto',
      total: 'Total',
      note: 'Nota',
      subtotal: 'Subtotal',
      discount: 'Descuento',
      tax: 'Impoconsumo (8%)',
      tip: 'Propina voluntaria',
      received: 'Recibido',
      change: 'Cambio / Vueltas',
      footer:
        '¡Gracias por elegir BT Restaurant! Propina voluntaria conforme a Ley 1935 de 2018.',
      print: 'Imprimir Ticket',
    },
    tables: {
      title: 'Salón & Mapa de Mesas',
      subtitle:
        'Control en vivo de ocupación, reservas y cuentas abiertas en BT Restaurant',
      refreshBtn: 'Actualizar estado',
      free: 'Libres',
      occupied: 'Ocupadas',
      reserved: 'Reservadas',
      allZones: 'Todas las zonas',
      capacity: 'Capacidad:',
      people: 'personas',
      customer: 'Cliente:',
      noActiveOrder: 'Sin orden activa en esta mesa.',
      takeOrder: 'Tomar Pedido',
      charge: 'Cobrar',
      paidToast: 'cobrada y liberada correctamente.',
    },
    kitchen: {
      title: 'Pantalla de Cocina (KDS)',
      activeOrders: 'comandas activas en flujo de preparación',
      refreshBtn: 'Refrescar comandas',
      pending: 'Pendientes',
      preparing: 'En Preparación',
      ready: 'Listos para Servir',
      emptyStage: 'Sin comandas en esta etapa.',
      customer: 'Cliente:',
      note: 'Nota:',
      startPrep: 'Preparar',
      markReady: 'Marcar Listo',
      charge: 'Cobrar',
    },
    history: {
      title: 'Historial de Ventas & Tickets',
      subtitle:
        'Consulta comprobantes en COP, cobra cuentas abiertas o imprime recibos',
      all: 'Todas',
      active: 'Activas',
      paid: 'Pagadas',
      cancelled: 'Anuladas',
      searchPlaceholder: 'Buscar folio, cliente o mesa...',
      empty: 'No se encontraron órdenes con los filtros seleccionados.',
      servedBy: 'Atendió:',
      customer: 'Cliente:',
      ticket: 'Ticket',
      charge: 'Cobrar',
      cancelOrder: 'Anular orden',
      cancelReason: 'Anulada desde historial por operador',
    },
    reports: {
      title: 'Reportes Financieros & KPIs',
      subtitle:
        'Indicadores reales de facturación en pesos colombianos (COP) · BT Restaurant',
      totalRevenue: 'Ventas Totales Pagadas',
      paidInvoices: 'facturas cobradas',
      avgTicket: 'Ticket Promedio',
      netSubtotal: 'Subtotal neto:',
      taxAndTips: 'Impoconsumo + Propinas',
      inKitchen: 'En Cocina / Por Cobrar',
      activeTables: 'mesas / comandas activas',
      byPaymentMethod: 'Ingresos por Método de Pago',
      noPaidSales: 'Aún no hay ventas cobradas.',
      byCategory: 'Ventas por Categoría del Menú',
      noCategoryData: 'Sin datos de categorías.',
      units: 'uds',
      topProducts: 'Platillos Más Vendidos',
      dish: 'Platillo',
      revenueCop: 'Ingresos COP',
      auditTitle: 'Bitácora de Auditoría y Seguridad (Solo Administrador)',
      adminOnly: 'OWASP Logging',
      noAuditLogs: 'Sin eventos de auditoría registrados aún.',
    },
    menuAdmin: {
      title: 'Gestión de Menú & Precios COP',
      subtitle:
        'Módulo exclusivo de Administrador · Actualiza disponibilidad y precios al instante',
      newDish: 'Nuevo Platillo',
      available: 'Disponible',
      soldOut: 'Agotado',
      save: 'Guardar',
      modalTitle: 'Agregar Nuevo Platillo',
      sku: 'SKU',
      priceCop: 'Precio (COP)',
      dishName: 'Nombre del platillo',
      description: 'Descripción',
      category: 'Categoría',
      photo: 'Fotografía real',
      creating: 'Guardando...',
      createDish: 'Crear Platillo',
    },
    usersAdmin: {
      title: 'Personal & Control de Roles (RBAC)',
      subtitle:
        'Administra accesos para Administrador, Cajero y Mesero en BT Restaurant',
      newStaff: 'Nuevo Colaborador',
      yourAccount: 'Tu cuenta',
      active: 'Activo',
      inactive: 'Inactivo',
      deactivate: 'Desactivar',
      reactivate: 'Reactivar',
      modalTitle: 'Registrar Nuevo Colaborador',
      fullName: 'Nombre completo',
      email: 'Correo electrónico',
      password: 'Contraseña segura (mín. 8 chars, 1 mayúscula y 1 número)',
      role: 'Rol',
      creating: 'Creando...',
      createAccount: 'Crear Cuenta',
    },
  },
  en: {
    common: {
      brandSubtitle: 'Colombia POS · COP',
      dayMode: 'Day',
      nightMode: 'Night',
      language: 'Language',
      typography: 'Typography',
      fontSans: 'Modern',
      fontSerif: 'Editorial',
      fontMono: 'Tech',
      logout: 'Sign out',
      loggingOut: 'Signing out...',
      refresh: 'Refresh',
      cancel: 'Cancel',
      save: 'Save',
      done: 'Done',
      close: 'Close',
      searchPlaceholder: 'Search dish, drink or SKU...',
      optional: 'optional',
      copCurrency: 'COP',
    },
    roles: {
      ADMIN: 'Administrator',
      CASHIER: 'Cashier',
      WAITER: 'Waiter',
      ADMIN_DESC: 'Full access: POS, register, menu, staff, reports & audit',
      CASHIER_DESC: 'Order entry, checkout, table closing & financial reports',
      WAITER_DESC: 'Table orders, kitchen dispatch & dining room status',
    },
    nav: {
      pos: 'Point of Sale',
      posShort: 'POS',
      tables: 'Floor & Tables',
      tablesShort: 'Tables',
      kitchen: 'Kitchen (KDS)',
      kitchenShort: 'Kitchen',
      history: 'Sales & Receipts',
      historyShort: 'Sales',
      reports: 'COP Reports',
      reportsShort: 'Reports',
      menuAdmin: 'Menu Manager',
      menuAdminShort: 'Menu',
      users: 'Staff & Roles',
      usersShort: 'Team',
      menuTitle: 'BT Restaurant Menu',
    },
    login: {
      badge: 'RBAC Role Control & OWASP Security',
      heroTitle:
        'Manage floor, kitchen, and checkout in real time from any device.',
      heroDesc:
        'Realistic Colombian Peso (COP) pricing with 8% consumption tax, voluntary tip, cash/card/Nequi payments, and instant Neon Postgres persistence.',
      title: 'Sign in',
      subtitle: 'Access with your Administrator, Cashier, or Waiter account.',
      emailLabel: 'Email address',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter your password',
      submit: 'Enter BT Restaurant',
      submitting: 'Verifying access...',
      demoHeading: 'Quick role access (Demo accounts)',
      loadDemo: 'Load',
      demoPasswordLabel: 'Demo password for all 3 roles:',
      connectionError: 'Could not connect to the server.',
      invalidCreds: 'Invalid credentials.',
    },
    pos: {
      title: 'Point of Sale · BT Restaurant',
      subtitle: 'Select dishes with real COP pricing · 8% Consumption Tax',
      searchLabel: 'Search menu dishes',
      allCategories: 'All',
      noResults: 'No dishes found matching',
      featured: 'Featured',
      soldOut: 'Sold Out',
      add: 'Add',
      currentOrder: 'Current Order',
      productSingular: 'item',
      productPlural: 'items',
      viewOrder: 'View Order',
      dineIn: 'Dine-In',
      takeout: 'Takeout',
      delivery: 'Delivery',
      selectTable: 'Select table',
      customerPlaceholder: 'Customer name (optional)',
      emptyCartTitle: 'Your order is empty',
      emptyCartDesc: 'Tap any dish from the menu to add it to the order.',
      kitchenNotePlaceholder: 'Kitchen note (e.g. no onions)',
      each: 'ea',
      tipLabel: 'Voluntary tip:',
      discountLabel: 'Discount (COP):',
      subtotal: 'Subtotal',
      discount: 'Discount',
      tax: 'Consumption Tax (8%)',
      tip: 'Tip',
      totalCop: 'Total COP',
      sendToKitchen: 'Send to Kitchen',
      payNow: 'Charge Now',
      chargeTitle: 'Checkout Order',
      free: 'Free',
      occupied: 'Occupied',
      reserved: 'Reserved',
      selectTableError: 'Select a table before placing the order.',
      orderSentToast: 'sent to kitchen',
      orderPaidToast: 'paid successfully.',
    },
    payment: {
      subtitle: 'Confirm payment method in Colombian Pesos',
      totalToCharge: 'Total Due',
      cash: 'Cash',
      cashSub: 'COP Bills',
      card: 'Card',
      cardSub: 'Debit / Credit',
      nequi: 'Nequi / Daviplata',
      nequiSub: 'Instant QR',
      transfer: 'Bank Transfer',
      transferSub: 'PSE / Bancolombia',
      cashReceivedLabel: 'Cash received (COP)',
      exact: 'Exact',
      missingAmount: 'Remaining due:',
      change: 'Change:',
      confirmPay: 'Confirm Payment',
      processing: 'Processing payment...',
    },
    receipt: {
      title: 'Receipt',
      taxId: 'NIT 901.842.510-3 · Colombia',
      address: 'Cra 15 # 85-42 · Colombia · Tel (601) 555-0192',
      orderLabel: 'Order',
      mode: 'Service',
      status: 'Status',
      table: 'Table',
      customer: 'Customer',
      servedBy: 'Served by',
      payment: 'Payment',
      qtyProduct: 'Qty / Item',
      total: 'Total',
      note: 'Note',
      subtotal: 'Subtotal',
      discount: 'Discount',
      tax: 'Consumption Tax (8%)',
      tip: 'Voluntary tip',
      received: 'Received',
      change: 'Change',
      footer:
        'Thank you for choosing BT Restaurant! Voluntary tip per Colombian Law 1935 of 2018.',
      print: 'Print Receipt',
    },
    tables: {
      title: 'Floor & Table Map',
      subtitle:
        'Live status of occupancy, reservations, and open tabs at BT Restaurant',
      refreshBtn: 'Refresh status',
      free: 'Free',
      occupied: 'Occupied',
      reserved: 'Reserved',
      allZones: 'All zones',
      capacity: 'Capacity:',
      people: 'guests',
      customer: 'Guest:',
      noActiveOrder: 'No active order on this table.',
      takeOrder: 'Take Order',
      charge: 'Checkout',
      paidToast: 'paid and released.',
    },
    kitchen: {
      title: 'Kitchen Display (KDS)',
      activeOrders: 'active tickets in preparation flow',
      refreshBtn: 'Refresh tickets',
      pending: 'Pending',
      preparing: 'Preparing',
      ready: 'Ready to Serve',
      emptyStage: 'No tickets in this stage.',
      customer: 'Guest:',
      note: 'Note:',
      startPrep: 'Start Prep',
      markReady: 'Mark Ready',
      charge: 'Checkout',
    },
    history: {
      title: 'Sales History & Receipts',
      subtitle:
        'Inspect COP receipts, settle open tabs, or print customer tickets',
      all: 'All',
      active: 'Active',
      paid: 'Paid',
      cancelled: 'Cancelled',
      searchPlaceholder: 'Search order #, guest, or table...',
      empty: 'No orders found for the selected filters.',
      servedBy: 'Served by:',
      customer: 'Guest:',
      ticket: 'Receipt',
      charge: 'Checkout',
      cancelOrder: 'Cancel order',
      cancelReason: 'Cancelled from history by operator',
    },
    reports: {
      title: 'Financial Reports & KPIs',
      subtitle:
        'Real-time revenue metrics in Colombian Pesos (COP) · BT Restaurant',
      totalRevenue: 'Total Paid Revenue',
      paidInvoices: 'paid invoices',
      avgTicket: 'Average Ticket',
      netSubtotal: 'Net subtotal:',
      taxAndTips: 'Tax + Tips',
      inKitchen: 'In Kitchen / Unpaid',
      activeTables: 'active tables / tickets',
      byPaymentMethod: 'Revenue by Payment Method',
      noPaidSales: 'No paid sales recorded yet.',
      byCategory: 'Sales by Menu Category',
      noCategoryData: 'No category data yet.',
      units: 'units',
      topProducts: 'Top Selling Dishes',
      dish: 'Dish',
      revenueCop: 'Revenue COP',
      auditTitle: 'Security & Audit Log (Admin Only)',
      adminOnly: 'OWASP Logging',
      noAuditLogs: 'No audit events recorded yet.',
    },
    menuAdmin: {
      title: 'Menu & COP Pricing Manager',
      subtitle:
        'Administrator only · Update availability and prices in real time',
      newDish: 'New Dish',
      available: 'Available',
      soldOut: 'Sold Out',
      save: 'Save',
      modalTitle: 'Add New Dish',
      sku: 'SKU',
      priceCop: 'Price (COP)',
      dishName: 'Dish name',
      description: 'Description',
      category: 'Category',
      photo: 'Real photo',
      creating: 'Saving...',
      createDish: 'Create Dish',
    },
    usersAdmin: {
      title: 'Staff & Role Access Control (RBAC)',
      subtitle:
        'Manage access for Administrator, Cashier, and Waiter in BT Restaurant',
      newStaff: 'New Staff Member',
      yourAccount: 'Your account',
      active: 'Active',
      inactive: 'Inactive',
      deactivate: 'Deactivate',
      reactivate: 'Reactivate',
      modalTitle: 'Register New Staff Member',
      fullName: 'Full name',
      email: 'Email address',
      password: 'Strong password (min 8 chars, 1 uppercase & 1 number)',
      role: 'Role',
      creating: 'Creating...',
      createAccount: 'Create Account',
    },
  },
};
