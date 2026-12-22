export interface NavItem {
  label: string;
  href: string;
}

export const SITE = {
  name: 'OneShell',
  shortName: 'osh',
  url: 'https://oneshell.sh',
  version: '0.1.0',
  releaseTag: 'v0.1.0',
  license: 'MIT OR Apache-2.0',
  binarySizeLabel: '12.0 MB',
  repoUrl: 'https://github.com/oneshell-sh/osh',
  releasesUrl: 'https://github.com/oneshell-sh/osh/releases/tag/v0.1.0',
  description:
    'Keep your dotfiles. Lose the lag. One fast, drop-in binary for Zsh, Bash, POSIX sh, and dash, up to 129x faster with existing configs and plugins.',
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
    status: 'Prebuilt in v0.1.0',
  },
  {
    target: 'aarch64-unknown-linux-gnu',
    platform: 'Linux ARM64',
    status: 'Next release (build from source today)',
  },
  {
    target: 'aarch64-apple-darwin',
    platform: 'macOS Apple Silicon',
    status: 'Next release (build from source today)',
  },
  {
    target: 'x86_64-apple-darwin',
    platform: 'macOS Intel',
    status: 'Build from source',
  },
] as const;
