import {
  Smartphone,
  Cpu,
  HardDrive,
  BatteryCharging,
  Zap,
  Camera,
  Wifi,
  Signal,
  Scale,
  Maximize2,
  Layers,
  Info,
} from 'lucide-react';

const SPEC_ICON_MAP = {
  display: Smartphone,
  screen: Smartphone,
  screen_size: Smartphone,
  processor: Cpu,
  cpu: Cpu,
  chipset: Cpu,
  ram: Layers,
  memory: Layers,
  storage: HardDrive,
  rom: HardDrive,
  internal: HardDrive,
  battery: BatteryCharging,
  charging: Zap,
  camera: Camera,
  main_camera: Camera,
  front_camera: Camera,
  os: Smartphone,
  operating_system: Smartphone,
  network: Signal,
  connectivity: Wifi,
  weight: Scale,
  dimensions: Maximize2,
};

export function SpecIcon({ specKey, className = 'h-5 w-5' }) {
  const normalized = String(specKey || '')
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, '_');
  const Icon = SPEC_ICON_MAP[normalized] || Info;
  return <Icon className={className} />;
}
