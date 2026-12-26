export interface NavItem {
  label: string;
  href: string;
}

const RELEASE_DOWNLOAD_BASE = 'https://github.com/oneshell-sh/osh/releases/download/v0.1.3';

export const SITE = {
  name: 'OneShell',
  shortName: 'osh',
  url: 'https://oneshell.sh',
  version: '0.1.3',
  releaseTag: 'v0.1.3',
  license: 'MIT OR Apache-2.0',
  binarySizeLabel: '13.1 MB',
  repoUrl: 'https://github.com/oneshell-sh/osh',
  releasesUrl: 'https://github.com/oneshell-sh/osh/releases/tag/v0.1.3',
  checksumsUrl: `${RELEASE_DOWNLOAD_BASE}/SHA256SUMS`,
  description:
    'Keep your dotfiles. Lose the lag. One drop-in binary for Zsh, Bash, POSIX sh, and dash. Hot loops run up to 122x faster; live Zsh highlighting and suggestions about 2x.',
  ogImage: '/og-image.png',
} as const;

export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Benchmarks', href: '/benchmarks' },
  { label: 'Docs', href: '/docs' },
];

export const COMPAT_TOOLS: readonly string[] = [
  'Oh My Zsh',
  'Powerlevel10k',
  'Starship',
  'fzf',
  'Atuin',
  'direnv',
  'zoxide',
  'Oh My Bash',
  'bash-completion',
  'tmux',
] as const;

export const RELEASE_TARGETS = [
  {
    target: 'x86_64-unknown-linux-gnu',
    platform: 'Linux x86-64',
    status: 'Prebuilt in v0.1.3 (glibc 2.28+)',
    archive: 'osh-v0.1.3-x86_64-unknown-linux-gnu.tar.gz',
    downloadUrl: `${RELEASE_DOWNLOAD_BASE}/osh-v0.1.3-x86_64-unknown-linux-gnu.tar.gz`,
  },
  {
    target: 'aarch64-unknown-linux-gnu',
    platform: 'Linux ARM64',
    status: 'Prebuilt in v0.1.3 (glibc 2.28+)',
    archive: 'osh-v0.1.3-aarch64-unknown-linux-gnu.tar.gz',
    downloadUrl: `${RELEASE_DOWNLOAD_BASE}/osh-v0.1.3-aarch64-unknown-linux-gnu.tar.gz`,
  },
  {
    target: 'aarch64-apple-darwin',
    platform: 'macOS Apple Silicon',
    status: 'Prebuilt in v0.1.3',
    archive: 'osh-v0.1.3-aarch64-apple-darwin.tar.gz',
    downloadUrl: `${RELEASE_DOWNLOAD_BASE}/osh-v0.1.3-aarch64-apple-darwin.tar.gz`,
  },
  {
    target: 'x86_64-apple-darwin',
    platform: 'macOS Intel',
    status: 'Prebuilt in v0.1.3',
    archive: 'osh-v0.1.3-x86_64-apple-darwin.tar.gz',
    downloadUrl: `${RELEASE_DOWNLOAD_BASE}/osh-v0.1.3-x86_64-apple-darwin.tar.gz`,
  },
] as const;
