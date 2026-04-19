'use client'

import { ConnectButton } from '@rainbow-me/rainbowkit'
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { formatEther, parseEther } from 'viem'
import { ADDRESSES } from '@/lib/wagmi'
import GameABI from '@/abi/DungeonGame.json'
import HeroABI from '@/abi/HeroNFT.json'
import GoldABI from '@/abi/GoldToken.json'
import { useState, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useBalance } from 'wagmi'

const CLASSES = ['⚔️ 战士', '🔮 法师', '🏹 射手']
const MONSTERS = [
  { name: 'Slime', stars: '⭐', reward: '5 GOLD' },
  { name: 'Goblin', stars: '⭐⭐', reward: '10 GOLD' },
  { name: 'Skeleton', stars: '⭐⭐⭐', reward: '20 GOLD' },
  { name: 'Troll', stars: '⭐⭐⭐⭐', reward: '40 GOLD' },
  { name: 'Dungeon Lord', stars: '💀💀💀💀💀', reward: '100 GOLD' },
]

export default function Home() {
  const { address } = useAccount()

  // ── 本地状态 ──
  const [heroName, setHeroName] = useState('')
  const [heroClass, setHeroClass] = useState(0)
  const [heroId, setHeroId] = useState('0')
  const [txMsg, setTxMsg] = useState('')

  const heroIdBig = BigInt(heroId || '0')

  // ── 链上读取 ──
  const { data: goldBalance } = useReadContract({
    address: ADDRESSES.goldToken,
    abi: GoldABI.abi,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: { enabled: !!address, refetchInterval: 30000 },
  })

  const { data: hero } = useReadContract({
    address: ADDRESSES.heroNFT,
    abi: HeroABI.abi,
    functionName: 'getHero',
    args: [heroIdBig],
    query: { refetchInterval: false },
  })

  const { data: cooldown } = useReadContract({
    address: ADDRESSES.game,
    abi: GameABI.abi,
    functionName: 'getCooldownRemaining',
    args: [heroIdBig],
    query: { refetchInterval: 10000 },
  })

  // ── 链上写入 ──
  const { writeContract, data: hash, isPending } = useWriteContract()
  const queryClient = useQueryClient()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })

  // 交易确认后刷新数据
  useEffect(() => {
    if (isSuccess) {
      setTxMsg('交易成功！')
      queryClient.invalidateQueries()
    }
  }, [isSuccess])

  const handleMint = () => {
    if (!heroName) return
    setTxMsg('等待签名...')
    writeContract({
      address: ADDRESSES.game,
      abi: GameABI.abi,
      functionName: 'mintHero',
      args: [heroName, heroClass],
      value: parseEther('0.01'),
    }, {
      onSuccess: () => setTxMsg('交易已提交，等待确认...'),
      onError: (e) => setTxMsg(`失败: ${e.message.slice(0, 60)}`),
    })
  }

  const handleBattle = (monsterId: number) => {
    setTxMsg('等待签名...')
    writeContract({
      address: ADDRESSES.game,
      abi: GameABI.abi,
      functionName: 'battle',
      args: [heroIdBig, monsterId],
    }, {
      onSuccess: () => setTxMsg('出战成功！等待结算...'),
      onError: (e) => setTxMsg(`失败: ${e.message.slice(0, 60)}`),
    })
  }

  const heroData = hero as any
  const isBusy = isPending || isConfirming
  const canBattle = !isBusy && cooldown === 0n

  // 组件内
  const { data: ethBalance, error: ethError } = useBalance({ address })

  console.log('ethBalance:', ethBalance)
  console.log('ethError:', ethError)

  return (
    <main className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-xl mx-auto space-y-6">

        {/* 头部 */}
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-yellow-400">⚔️ Dungeon Game</h1>
          <ConnectButton />
        </div>

        {/* GOLD 余额 */}
        {/* {address && (
          <div className="bg-gray-800 rounded-xl p-4 flex justify-between">
            <span className="text-gray-400">💰 GOLD 余额</span>
            <span className="text-yellow-400 font-bold">
              {goldBalance !== undefined ? formatEther(goldBalance as bigint) : '...'}
            </span>
          </div>
        )} */}
        {address && (
          <div className="bg-gray-800 rounded-xl p-4 flex justify-between items-center">
            <div className="flex gap-6">
              <span className="text-gray-400">
                ⟠ <span className="text-white font-bold">
                  {ethBalance ? parseFloat(formatEther(ethBalance.value)).toFixed(4) : '...'} ETH
                </span>
              </span>
              <span className="text-gray-400">
                💰 <span className="text-yellow-400 font-bold">
                  {goldBalance !== undefined ? parseFloat(formatEther(goldBalance as bigint)).toFixed(2) : '...'} GOLD
                </span>
              </span>
            </div>
          </div>
        )}

        {/* 交易状态 */}
        {txMsg && (
          <div className="bg-blue-900 border border-blue-500 rounded-xl p-3 text-sm text-blue-200">
            {isConfirming ? '⏳ ' : '✅ '}{txMsg}
          </div>
        )}

        {/* 铸造英雄 */}
        <div className="bg-gray-800 rounded-xl p-5 space-y-3">
          <h2 className="text-lg font-bold">🧙 铸造英雄</h2>
          <input
            className="w-full bg-gray-700 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-yellow-500"
            placeholder="英雄名字"
            value={heroName}
            onChange={e => setHeroName(e.target.value)}
          />
          <div className="flex gap-2">
            {CLASSES.map((name, i) => (
              <button key={i} onClick={() => setHeroClass(i)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors
                  ${heroClass === i ? 'bg-yellow-500 text-black' : 'bg-gray-700 hover:bg-gray-600'}`}>
                {name}
              </button>
            ))}
          </div>
          <button onClick={handleMint} disabled={isBusy || !heroName || !address}
            className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:bg-gray-600 
                       disabled:cursor-not-allowed py-3 rounded-xl font-bold transition-colors">
            {isBusy ? '处理中...' : '铸造 (0.01 ETH)'}
          </button>
        </div>

        {/* 英雄面板 */}
        <div className="bg-gray-800 rounded-xl p-5 space-y-3">
          <h2 className="text-lg font-bold">🛡️ 英雄面板</h2>
          <input
            className="w-full bg-gray-700 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-yellow-500"
            placeholder="输入 Token ID 查询英雄"
            value={heroId}
            onChange={e => setHeroId(e.target.value)}
          />
          {heroData?.level > 0 && (
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: '名字', value: heroData.name, color: 'text-white' },
                { label: '等级', value: heroData.level, color: 'text-white' },
                { label: '职业', value: CLASSES[heroData.heroClass], color: 'text-white' },
                { label: '⚔️ 攻击', value: heroData.attack, color: 'text-red-400' },
                { label: '🛡️ 防御', value: heroData.defense, color: 'text-blue-400' },
                { label: '❤️ 血量', value: heroData.hp, color: 'text-green-400' },
              ].map(({ label, value, color }) => (
                <div key={label} className="bg-gray-700 rounded-lg p-2">
                  <p className="text-gray-400 text-xs">{label}</p>
                  <p className={`font-bold ${color}`}>{value}</p>
                </div>
              ))}
            </div>
          )}
          {cooldown !== undefined && (
            <p className="text-center text-sm">
              {cooldown === 0n
                ? <span className="text-green-400">✅ 可以出战</span>
                : <span className="text-yellow-400">⏳ 冷却中：{Number(cooldown)}秒</span>
              }
            </p>
          )}
        </div>

        {/* 战斗 */}
        <div className="bg-gray-800 rounded-xl p-5 space-y-2">
          <h2 className="text-lg font-bold">⚔️ 挑战地下城</h2>
          {MONSTERS.map((m, i) => (
            <button key={i} onClick={() => handleBattle(i)}
              disabled={!canBattle || !address}
              className="w-full flex justify-between items-center
                         bg-red-900 hover:bg-red-800 disabled:bg-gray-700 
                         disabled:cursor-not-allowed px-4 py-3 rounded-xl 
                         transition-colors font-medium">
              <span>{m.stars} {m.name}</span>
              <span className="text-yellow-400 text-sm">{m.reward}</span>
            </button>
          ))}
        </div>

      </div>
    </main>
  )
}