const catalogue = [
  ['ridgeline-pack', 'Ridgeline 32L Backpack', 'Packs', 12900, 28, ['hiking', 'storage', 'lightweight'], 'An all-day hiking pack with a ventilated back panel, padded hip belt, and stretch pockets for layers and trail snacks. The 32 L main compartment fits a hydration reservoir.'],
  ['ember-bottle', 'Ember Insulated Bottle', 'Accessories', 3800, 46, ['hydration', 'hiking', 'camping'], 'A 750 mL double-wall stainless steel bottle that keeps cold drinks cold on long hikes. The leak-resistant loop cap clips easily to a pack.'],
  ['highline-boots', 'Highline Hiking Boots', 'Footwear', 16800, 17, ['hiking', 'waterproof', 'traction'], 'Mid-height hiking boots with a water-resistant leather upper, a cushioned footbed, and grippy lugs for wet rock and loose gravel. Sample size US 9.'],
  ['canopy-tent', 'Canopy 2P Tent', 'Camping', 22900, 12, ['camping', 'shelter', 'waterproof'], 'A freestanding two-person tent with a mesh canopy, taped rainfly, and two vestibules. Color-coded clips make setup quicker at the end of the day.'],
  ['embers-sleeping-bag', 'Embers 20°F Sleeping Bag', 'Camping', 14900, 14, ['camping', 'insulated', 'shelter'], 'A three-season synthetic sleeping bag with a shaped hood and full-length zip. The water-resistant shell and included compression sack are made for damp campsites and small packs.'],
  ['switchback-daypack', 'Switchback 18L Daypack', 'Packs', 7900, 23, ['hiking', 'storage', 'lightweight'], 'A low-profile 18 L daypack with a breathable harness and a front bungee for a damp shell. Two side pockets keep bottles handy on the move.'],
  ['dusk-headlamp', 'Dusk 350 Headlamp', 'Accessories', 3400, 35, ['hiking', 'camping', 'lightweight'], 'A 350-lumen rechargeable headlamp with a tilting beam, red night mode, and an adjustable strap. A lockout switch keeps it from turning on in your pack.'],
  ['drift-shell', 'Drift Rain Shell', 'Apparel', 11900, 16, ['hiking', 'waterproof', 'lightweight'], 'A fully seam-taped rain shell with an adjustable hood, vented underarms, and a drop-tail hem. Packs into its own hand pocket. Sample size M.'],
  ['alpine-cookset', 'Alpine Nesting Cookset', 'Camping', 5400, 21, ['camping', 'cookware', 'lightweight'], 'A compact two-pot stainless steel cookset with folding handles and a vented lid. The pots nest together to make room for a small stove.'],
  ['summit-trail-runners', 'Summit Trail Runners', 'Footwear', 11600, 19, ['hiking', 'traction', 'lightweight'], 'Breathable trail shoes with a rock plate and multidirectional lugs for mixed terrain. Reinforced toe caps protect against roots and scree. Sample size US 9.'],
  ['meadow-fleece', 'Meadow Grid Fleece', 'Apparel', 7400, 20, ['hiking', 'insulated', 'lightweight'], 'A breathable quarter-zip fleece with a soft grid lining and a tall collar. Wear it on its own around camp or under a shell on colder walks. Sample size M.'],
  ['timber-mug', 'Timber Enamel Mug', 'Camping', 1600, 33, ['camping', 'hydration', 'cookware'], 'A 350 mL enamel-coated steel mug with a rolled rim and a large handle. Light enough to clip to a pack and sturdy enough for years around the campfire.'],
  ['treeline-socks', 'Treeline Merino Socks', 'Apparel', 2400, 48, ['hiking', 'insulated', 'footwear'], 'Midweight merino-blend hiking socks with a flat toe seam, cushioned heel, and ribbed arch support. Fits US sizes 8–11.'],
  ['basecamp-chair', 'Basecamp Folding Chair', 'Camping', 6900, 10, ['camping', 'lightweight', 'shelter'], 'A compact camp chair with a shock-corded aluminum frame and ripstop seat. The chair packs into a small carry sleeve and supports up to 110 kg.'],
  ['ascent-poles', 'Ascent Carbon Trekking Poles', 'Accessories', 10900, 0, ['hiking', 'traction', 'lightweight'], 'A pair of telescoping carbon-shaft poles with cork grips and carbide tips. External locks allow length adjustments from 100 to 135 cm.'],
  ['eddy-dry-bag', 'Eddy 10L Dry Bag', 'Packs', 2900, 26, ['storage', 'waterproof', 'camping'], 'A seam-welded 10 L dry bag with a roll-top buckle and a low-profile oval base. Stows a spare layer and electronics through rain or paddle splashes.'],
]

export const products = catalogue.map(([slug, name, category, priceCents, stock, tags, description]) => ({
  slug, name, category, priceCents, stock, tags, description, image: `/images/${slug}.webp`,
}))
