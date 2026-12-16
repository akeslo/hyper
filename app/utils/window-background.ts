import Color from 'color';

// Dark enough for the default light text to stay readable
export const backgroundPresets = [
  {name: 'Navy', color: '#0b1d3a'},
  {name: 'Teal', color: '#06302f'},
  {name: 'Forest', color: '#0c2a1a'},
  {name: 'Plum', color: '#2a1035'},
  {name: 'Maroon', color: '#3a0f14'},
  {name: 'Brown', color: '#2e1e0f'},
  {name: 'Slate', color: '#1f2530'}
];

// The color a window chose replaces the configured one, but not its opacity
export const applyBackgroundOverride = (configured: string, override?: string) => {
  if (!override) {
    return configured;
  }
  const alpha = Color(configured).alpha();
  return alpha < 1 ? Color(override).alpha(alpha).string() : override;
};
