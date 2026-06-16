export function getCategoryIcon(name: string): string {
  const n = name.toLowerCase();

  // Specific match for major categories
  if (n === 'all' || n === 'all streams') return 'grid-outline';
  if (n === 'waste') return 'trash-outline';
  if (n === 'products' || n === 'product') return 'cube-outline';
  if (n === 'services' || n === 'service') return 'construct-outline';
  if (n === 'machinaries' || n === 'machinery' || n === 'machines' || n === 'machine')
    return 'settings-outline';
  if (n === 'woods' || n === 'wood') return 'leaf-outline';

  // Name keyword matching
  if (n.includes('paper') || n.includes('cardboard') || n.includes('carton') || n.includes('kraft'))
    return 'document-text-outline';
  if (
    n.includes('plastic') ||
    n.includes('pet') ||
    n.includes('bottle') ||
    n.includes('hdpe') ||
    n.includes('ldpe') ||
    n.includes('poly')
  )
    return 'water-outline';
  if (
    n.includes('metal') ||
    n.includes('copper') ||
    n.includes('iron') ||
    n.includes('steel') ||
    n.includes('aluminum') ||
    n.includes('scrap') ||
    n.includes('brass')
  )
    return 'hammer-outline';
  if (n.includes('glass')) return 'color-lens-outline';
  if (
    n.includes('e-waste') ||
    n.includes('electronic') ||
    n.includes('battery') ||
    n.includes('pc') ||
    n.includes('laptop') ||
    n.includes('mobile') ||
    n.includes('phone') ||
    n.includes('cable') ||
    n.includes('wire')
  )
    return 'hardware-chip-outline';
  if (
    n.includes('chemical') ||
    n.includes('oil') ||
    n.includes('gas') ||
    n.includes('acid') ||
    n.includes('solvent')
  )
    return 'flask-outline';
  if (
    n.includes('textile') ||
    n.includes('fabric') ||
    n.includes('clothes') ||
    n.includes('cotton') ||
    n.includes('yarn') ||
    n.includes('jute')
  )
    return 'shirt-outline';
  if (n.includes('rubber') || n.includes('tyre') || n.includes('tread')) return 'disc-outline';
  if (
    n.includes('organic') ||
    n.includes('food') ||
    n.includes('agriculture') ||
    n.includes('compost') ||
    n.includes('feed')
  )
    return 'nutrition-outline';
  if (
    n.includes('construction') ||
    n.includes('demolition') ||
    n.includes('brick') ||
    n.includes('cement') ||
    n.includes('concrete')
  )
    return 'business-outline';
  if (n.includes('timber') || n.includes('plywood') || n.includes('furniture'))
    return 'albums-outline';
  if (
    n.includes('hazard') ||
    n.includes('hazardous') ||
    n.includes('medical') ||
    n.includes('toxic')
  )
    return 'nuclear-outline';
  if (
    n.includes('consult') ||
    n.includes('audit') ||
    n.includes('legal') ||
    n.includes('advisor') ||
    n.includes('management')
  )
    return 'briefcase-outline';
  if (
    n.includes('repair') ||
    n.includes('maintenance') ||
    n.includes('service') ||
    n.includes('work')
  )
    return 'build-outline';
  if (
    n.includes('logistic') ||
    n.includes('transport') ||
    n.includes('shipping') ||
    n.includes('truck') ||
    n.includes('delivery')
  )
    return 'bus-outline';
  if (n.includes('install') || n.includes('set up')) return 'download-outline';
  if (
    n.includes('equipment') ||
    n.includes('tool') ||
    n.includes('generator') ||
    n.includes('motor') ||
    n.includes('engine') ||
    n.includes('compressor')
  )
    return 'cog-outline';
  if (n.includes('manufact') || n.includes('product') || n.includes('assembl'))
    return 'git-branch-outline';
  if (n.includes('packag') || n.includes('box') || n.includes('wrap')) return 'logo-dropbox';
  if (n.includes('retail') || n.includes('shop') || n.includes('store'))
    return 'storefront-outline';
  if (n.includes('commercial') || n.includes('business')) return 'wallet-outline';
  if (n.includes('industrial') || n.includes('factory') || n.includes('plant'))
    return 'business-outline';

  // Default fallbacks based on string length/char codes to give a deterministic "unique" icon
  const fallbackIcons = [
    'cube-outline',
    'pricetag-outline',
    'bookmark-outline',
    'options-outline',
    'layers-outline',
    'funnel-outline',
  ];
  const charSum = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return fallbackIcons[charSum % fallbackIcons.length];
}
