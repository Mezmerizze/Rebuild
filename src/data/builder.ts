// Builder options. Leave price as null until real prices exist; the summary keeps its placeholder until all three are set.
//
// `layer` is the number of the image in src/assets/builder:
//   skin -> "Top N.webp", core -> "Middle N.webp", base -> "Bottom N.webp"
// The three layers share one frame, so any combination stacks into one shoe.
// The first option in each group is the default. Base ids street / all-terrain / court are linked from the Bases section.
export type Option = { id: string; code: string; name: string; desc: string; selected: boolean; layer: number; price: number | null };
export type Group = { id: 'base' | 'core' | 'skin'; letter: string; part: string; axis: string; options: Option[] };

export const groups: Group[] = [
  {
    id: 'skin',
    letter: 'A',
    part: 'Skin',
    axis: 'Condition',
    options: [
      { id: 'aero', code: 'AER', name: 'AeroKnit', desc: 'Ultra-breathable summer mesh.', selected: true, layer: 1, price: null },
      { id: 'shield', code: 'SHD', name: 'ShieldShell', desc: 'Waterproof, fleece-lined, wind-resistant.', selected: false, layer: 2, price: null },
      { id: 'suede', code: 'SUE', name: 'StudioSuede', desc: 'Refined lifestyle finish.', selected: false, layer: 5, price: null },
      { id: 'trek', code: 'TRK', name: 'TrekKnit', desc: 'Abrasion-resistant knit for rough ground.', selected: false, layer: 3, price: null },
      { id: 'strap', code: 'SWF', name: 'SwiftStrap', desc: 'Quick-entry strap closure.', selected: false, layer: 4, price: null },
      { id: 'fog', code: 'FOG', name: 'FogShell', desc: 'Matte, weather-sealed everyday shell.', selected: false, layer: 6, price: null },
    ],
  },
  {
    id: 'core',
    letter: 'B',
    part: 'Core',
    axis: 'Feel',
    options: [
      { id: 'rebound', code: 'RBD', name: 'Rebound', desc: 'Soft, high-stack. Built for running.', selected: true, layer: 3, price: null },
      { id: 'stability', code: 'STB', name: 'Stability', desc: 'Firm, zero-drop. For lifting and walking.', selected: false, layer: 2, price: null },
      { id: 'orthotic', code: 'ORT', name: 'Orthotic', desc: 'Heat-moldable custom arch profile.', selected: false, layer: 1, price: null },
      { id: 'cushion', code: 'CSH', name: 'Cushion', desc: 'Max-cushion landing for long miles.', selected: false, layer: 4, price: null },
      { id: 'flex', code: 'FLX', name: 'Flex', desc: 'Pliable forefoot for studio and agility.', selected: false, layer: 5, price: null },
      { id: 'guard', code: 'GRD', name: 'Guard', desc: 'Rock-plate protection underfoot.', selected: false, layer: 6, price: null },
    ],
  },
  {
    id: 'base',
    letter: 'C',
    part: 'Base',
    axis: 'Surface',
    options: [
      { id: 'street', code: 'STR', name: 'Street', desc: 'Flat profile, high-traction wet-grip rubber.', selected: true, layer: 2, price: null },
      { id: 'all-terrain', code: 'ATN', name: 'All-Terrain', desc: 'Deep 5 mm multidirectional lugs.', selected: false, layer: 1, price: null },
      { id: 'court', code: 'CRT', name: 'Court', desc: 'Non-marking, high-grip pivot chassis.', selected: false, layer: 3, price: null },
      { id: 'studio', code: 'STD', name: 'Studio', desc: 'Low, flat sole for floor work.', selected: false, layer: 4, price: null },
      { id: 'trail', code: 'TRL', name: 'Trail', desc: 'Aggressive lugs for loose ground.', selected: false, layer: 5, price: null },
    ],
  },
];
