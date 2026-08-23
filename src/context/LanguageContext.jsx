import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const LanguageContext = createContext(null)

export const LANG_OPTIONS = {
  EN: 'English',
  AM: 'አማርኛ',
  OR: 'Afan Oromo',
}

export const translations = {
  EN: {
    nav: {
      home: 'Home',
      properties: 'Properties',
      how: 'How It Works',
      about: 'About',
      contact: 'Contact',
      signIn: 'Sign In',
      listProperties: 'List Properties',
      myProfile: 'My Profile',
      myChats: 'My Chats',
      logOut: 'Log out',
      search: 'Search',
      allSystems: 'All systems operational',
      helpCenter: 'Help Center',
      forAgents: 'For Agents',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
    },
    home: {
      badge: "Ethiopia's #1 Verified Real-Estate Marketplace",
      headline1: 'Find Your',
      headline2: 'Perfect',
      headline3: 'Property with',
      trust: 'Trust',
      subtitle: 'Find, rent, or buy verified properties — with brokers you can actually trust.',
      verified: '100% Verified listings',
      owners: 'ID-checked owners',
      liveNow: 'LIVE NOW',
      forRent: 'FOR RENT',
      forSale: 'FOR SALE',
      viewCount: 'views',
    },
    search: {
      placeholder: 'Search properties…',
      placeholderPeople: 'Search properties or people…',
      reset: 'Reset',
      sale: 'For Sale',
      rent: 'For Rent',
      allLocations: 'all locations',
      results: 'listing',
      resultsPlural: 'listings',
      browse: 'BROWSE PROPERTIES',
      heading: 'Verified properties in Ethiopia',
      subheading: 'All listings are independently verified before going live.',
      searchLabel: 'Search',
      searchSummary: 'Search',
      typeFilter: 'Type filter active',
    },
    auth: {
      welcome: 'Welcome back',
      info: 'Sign in to continue managing listings, saved homes, and conversations.',
      phone: 'Phone number *',
      password: 'Password *',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
      login: 'Log in',
      forgot: 'Forgot password?',
      noAccount: 'Don’t have an account?',
      signUp: 'Sign Up',
      secureLogin: 'Secure login',
      trustedMarketplace: 'Trusted property marketplace',
      findHome: 'Find your home',
      easier: 'Welcome back to simpler home hunting.',
      trustedCopy: 'Browse homes and rentals vetted by trusted agents.',
      secureCopy: 'Your account and inbox stay protected and private.',
      fastCopy: 'Connect with owners and agents in just a few taps.',
    },
    common: {
      continue: 'Continue',
      backToProfile: 'Back to profile',
      backToHome: 'Back to Home',
      cancel: 'Cancel',
      loading: 'Loading…',
      next: 'Next',
      submit: 'Submit',
    },
    properties: {
      browseLabel: 'Browse all properties',
      propertiesFound: 'properties found',
      noResults: 'No listings match the current filters.',
    },
  },
  AM: {
    nav: {
      home: 'መነሻ',
      properties: 'ንብረቶች',
      how: 'እንዴት ይሰራል',
      about: 'ስለ እኛ',
      contact: 'አግኙን',
      signIn: 'ግባ',
      listProperties: 'ንብረት ያስመዝግቡ',
      myProfile: 'መገለጫዬ',
      myChats: 'ውይይቶቼ',
      logOut: 'ውጣ',
      search: 'ፍለጋ',
      allSystems: 'ሁሉም ስርዓቶች የሚሰሩ ናቸው',
      helpCenter: 'የእርዳታ ማእከል',
      forAgents: 'ለወኪሎች',
      openMenu: 'ምናሌ ክፈት',
      closeMenu: 'ምናሌ ዝጋ',
    },
    home: {
      badge: 'በኢትዮጵያ በጣም አስተማማኝ የቤት ሽያጭ ገበያ',
      headline1: 'ቤትህን',
      headline2: 'በተረጋጋ',
      headline3: 'መምረጥ',
      trust: 'እምነት',
      subtitle: 'የተረጋገጡ ንብረቶችን ያግኙ — በእርስዎ ሊታመኑ የሚችሉ ዋና ተከላካዮች።',
      verified: '100% የተረጋገጡ እቃዎች',
      owners: 'የተረጋገጡ ባለቤቶች',
      liveNow: 'አሁን በስር',
      forRent: 'ለነበረ',
      forSale: 'ለመሸጥ',
      viewCount: 'እይታዎች',
    },
    search: {
      placeholder: 'ንብረቶችን ፈልግ…',
      placeholderPeople: 'ንብረቶች ወይም ሰዎችን ፈልግ…',
      reset: 'ዳግም አስጀምር',
      sale: 'ለመሸጥ',
      rent: 'ለነበረ',
      allLocations: 'ሁሉም አካባቢዎች',
      results: 'ንብረት',
      resultsPlural: 'ንብረቶች',
      browse: 'ንብረቶችን ያስሱ',
      heading: 'በኢትዮጵያ የተረጋገጡ ንብረቶች',
      subheading: 'ሁሉም እቃዎች ከመጀመሪያ የተረጋገጡ ናቸው።',
      searchLabel: 'ፍለጋ',
      searchSummary: 'ፍለጋ',
      typeFilter: 'የአይነት ማጣሪያ ነበር',
    },
    auth: {
      welcome: 'እንኳን በደህና መጡ',
      info: 'እቃዎችን፣ የተቀመጡ ቤቶችን እና ውይይቶችን ለመቆጣጠር ይግቡ።',
      phone: 'ስልክ ቁጥር *',
      password: 'የይለፍ ቃል *',
      showPassword: 'የይለፍ ቃል አሳይ',
      hidePassword: 'የይለፍ ቃል ደብቅ',
      login: 'ግባ',
      forgot: 'የይለፍ ቃል ረሱ?',
      noAccount: 'መለያ የለዎትም?',
      signUp: 'ይመዝገቡ',
      secureLogin: 'ደህንነቱ የተጠበቀ መግቢያ',
      trustedMarketplace: 'የታመነ የንብረት ገበያ',
      findHome: 'ቤትን ያግኙ',
      easier: 'በቀላሉ ቤት መፈለግ ይጀምሩ።',
      trustedCopy: 'በአስተማማኝ ወኪሎች የተጠናቀቁ ቤቶችን ያስሱ።',
      secureCopy: 'መለያዎ እና ኢሜል ደህንነት ተጠብቆ ይቆያል።',
      fastCopy: 'ከባለቤቶች እና ወኪሎች በፍጥነት ይገናኙ።',
    },
    common: {
      continue: 'ቀጥል',
      backToProfile: 'ወደ መገለጫ ተመለስ',
      backToHome: 'ወደ መነሻ ተመለስ',
      cancel: 'ሰርዝ',
      loading: 'በመጫን ላይ…',
      next: 'ቀጣይ',
      submit: 'ላክ',
    },
    properties: {
      browseLabel: 'ሁሉንም ንብረቶች ያስሱ',
      propertiesFound: 'ንብረቶች ተገኝተዋል',
      noResults: 'በአሁኑ ማጣሪያ ምንም እቃ አልተገኘም።',
    },
  },
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    const stored = localStorage.getItem('ethiodelala_lang')
    return stored && translations[stored] ? stored : 'EN'
  })

  useEffect(() => {
    localStorage.setItem('ethiodelala_lang', language)
    document.documentElement.lang = language === 'AM' ? 'am' : 'en'
  }, [language])

  const value = useMemo(() => ({
    language,
    setLanguage,
    messages: translations[language] || translations.EN,
    isAmharic: language === 'AM',
  }), [language])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useLanguage must be used within LanguageProvider')
  return context
}
