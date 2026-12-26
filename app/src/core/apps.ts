/** Apps the bubble can watch, and the budget each one draws from. */
export const WATCHABLE = [
  { pkg: 'in.swiggy.android', name: 'Swiggy', categoryId: 'food' },
  { pkg: 'com.application.zomato', name: 'Zomato', categoryId: 'food' },
  { pkg: 'com.grofers.customerapp', name: 'Blinkit', categoryId: 'groceries' },
  { pkg: 'com.zeptoconsumerapp', name: 'Zepto', categoryId: 'groceries' },
  { pkg: 'in.amazon.mShop.android.shopping', name: 'Amazon', categoryId: 'shopping' },
  { pkg: 'com.flipkart.android', name: 'Flipkart', categoryId: 'shopping' },
  { pkg: 'com.myntra.android', name: 'Myntra', categoryId: 'shopping' },
  { pkg: 'com.ubercab', name: 'Uber', categoryId: 'travel' },
  { pkg: 'com.olacabs.customer', name: 'Ola', categoryId: 'travel' },
] as const;

export const categoryForApp = (pkg?: string) => WATCHABLE.find((a) => a.pkg === pkg)?.categoryId ?? 'food';
