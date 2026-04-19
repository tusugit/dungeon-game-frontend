import { getDefaultConfig } from '@rainbow-me/rainbowkit'
import { sepolia } from 'wagmi/chains'
import { http } from 'wagmi'

export const config = getDefaultConfig({
  appName: 'DungeonGame',
  projectId: 'f54c81f04401038d7f0e0cc0754bd588', // 先用这个测试，之后去 cloud.walletconnect.com 换
  chains: [sepolia],
  ssr: false,
  transports: {
    [sepolia.id]: http('https://eth-sepolia.g.alchemy.com/v2/F47f6J5rosU3iXj8ShT8a'),
  },
})

export const ADDRESSES = {
  game: '0x773aeEff019b1113Cd1A57BB1F7F72B5E8cAf802' as `0x${string}`,
  heroNFT: '0x7ae08b23E2B2D8405675547a49C19264f86e5EB3' as `0x${string}`,
  goldToken: '0x7117ebFC6B5096A8e381f89cF7229b5e89967EC0' as `0x${string}`,
}