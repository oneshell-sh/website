export interface NavItem {
  label: string;
  href: string;
}

export const SITE = {
  name: 'OneShell',
  shortName: 'osh',
  url: 'https://oneshell.sh',
  version: '0.1.2',
  releaseTag: 'v0.1.2',
  license: 'MIT OR Apache-2.0',
  binarySizeLabel: '13.1 MB',
  repoUrl: 'https://github.com/oneshell-sh/osh',
  releasesUrl: 'https://github.com/oneshell-sh/osh/releases/tag/v0.1.2',
  description:
    'Keep your dotfiles. Lose the lag. One drop-in binary for Zsh, Bash, POSIX sh, and dash. Hot loops run up to 122x faster; live Zsh highlighting and suggestions about 2x.',
  ogImage: '/og-image.png',
} as const;

export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Benchmarks', href: '/benchmarks' },
  { label: 'Docs', href: '/docs' },
];

export const RELEASE_TARGETS = [
  {
    target: 'x86_64-unknown-linux-gnu',
    platform: 'Linux x86-64',
    status: 'Prebuilt in v0.1.2 (glibc 2.28+)',
  },
  {
    target: 'aarch64-unknown-linux-gnu',
    platform: 'Linux ARM64',
    status: 'Prebuilt in v0.1.2 (glibc 2.28+)',
  },
  {
    target: 'aarch64-apple-darwin',
    platform: 'macOS Apple Silicon',
    status: 'Prebuilt in v0.1.2',
  },
  {
    target: 'x86_64-apple-darwin',
    platform: 'macOS Intel',
    status: 'Prebuilt in v0.1.2',
  },
] as const;
