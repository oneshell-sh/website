export interface NavItem {
  label: string;
  href: string;
}

export const SITE = {
  name: 'OneShell',
  shortName: 'osh',
  domain: 'oneshell.sh',
  url: 'https://oneshell.sh',
  version: '0.1.0',
  releaseTag: 'v0.1.0',
  license: 'MIT OR Apache-2.0',
  rustEdition: '2024',
  msrv: '1.88',
  binarySizeLabel: '12.0 MB',
  repoUrl: 'https://github.com/oneshell-sh/osh',
  releasesUrl: 'https://github.com/oneshell-sh/osh/releases/tag/v0.1.0',
  forgeRepoUrl: 'https://github.com/oneshell-sh/forge',
  installScriptUrl: 'https://oneshell.sh/install.sh',
  description:
    'OneShell (osh) is a single-binary Rust multicall shell supporting Zsh 5.9.2, GNU Bash 5.3, and POSIX sh with a built-in Tier-2 Forge JIT compiler.',
  ogImage: '/og-image.png',
} as const;

export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Compatibility', href: '/#compatibility' },
  { label: 'Execution', href: '/#execution' },
  { label: 'Verification', href: '/#verification' },
  { label: 'Docs', href: '/docs' },
  { label: 'Architecture', href: '/architecture' },
];

export const FOOTER_COLUMNS = [
  {
    heading: 'Product',
    links: [
      { label: 'Multicall dispatch', href: '/#multicall' },
      { label: 'Compatibility ledger', href: '/#compatibility' },
      { label: 'Tier-2 Forge JIT', href: '/#execution' },
      { label: 'Install osh', href: '/#install' },
    ],
  },
  {
    heading: 'Reference',
    links: [
      { label: 'Documentation', href: '/docs' },
      { label: 'Architecture', href: '/architecture' },
      { label: 'Formal verification', href: '/#verification' },
      { label: 'Install script', href: '/install.sh' },
    ],
  },
  {
    heading: 'Source',
    links: [
      { label: 'oneshell-sh/osh', href: SITE.repoUrl, external: true },
      { label: 'Release v0.1.0', href: SITE.releasesUrl, external: true },
      { label: 'oneshell-sh/forge', href: SITE.forgeRepoUrl, external: true },
      { label: 'MIT OR Apache-2.0', href: '/docs#license' },
    ],
  },
] as const;

export const RELEASE_TARGETS = [
  {
    target: 'x86_64-unknown-linux-gnu',
    platform: 'Linux x86-64',
    archive: 'osh-v0.1.0-x86_64-unknown-linux-gnu.tar.gz',
    status: 'Release workflow',
  },
  {
    target: 'aarch64-unknown-linux-gnu',
    platform: 'Linux ARM64',
    archive: 'osh-v0.1.0-aarch64-unknown-linux-gnu.tar.gz',
    status: 'Release workflow',
  },
  {
    target: 'aarch64-apple-darwin',
    platform: 'macOS Apple Silicon',
    archive: 'osh-v0.1.0-aarch64-apple-darwin.tar.gz',
    status: 'Release workflow',
  },
  {
    target: 'x86_64-apple-darwin',
    platform: 'macOS Intel',
    archive: 'osh-v0.1.0-x86_64-apple-darwin.tar.gz',
    status: 'Detected by install.sh',
  },
] as const;
