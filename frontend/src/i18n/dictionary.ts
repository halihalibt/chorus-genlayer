export type Locale = "en" | "zh";

export interface ChorusDict {
  brandSub: string;
  chainLive: string;
  chainSandbox: string;
  chainSyncing: string;
  chainOffline: string;
  connectWallet: string;
  newProposalBtn: string;
  proposalSlabPrefix: string;
  charterSlabPrefix: string;
  carouselTitle: string;
  filamentHint: string;
  whaleToggleLabel: string;
  whaleToggleActive: string;
  runAuditBtn: string;
  rerunAuditBtn: string;
  auditingBtn: string;
  connectToAuditBtn: string;
  sandboxAuditBtn: string;
  statusConsolidating: string;
  statusFinalized: string;
  escrowBackedLabel: string;
  complianceScoreLabel: string;
  justificationLabel: string;
  sourceVerified: string;
  sourcePending: string;
  audioOn: string;
  audioOff: string;
  drawerTitle: string;
  drawerSub: string;
  fieldTitle: string;
  fieldProposer: string;
  fieldBudget: string;
  fieldArticle: string;
  fieldProposalUrl: string;
  fieldCharterUrl: string;
  fieldRationale: string;
  submitProposalBtn: string;
  submittingBtn: string;
  sandboxHint: string;
  walletTitle: string;
  walletSub: string;
  detectedWallets: string;
  noWalletMsg: string;
  disconnect: string;
  switchStudioNet: string;
  gaslessHint: string;
  txSwitching: string;
  txSign: string;
  txSubmitted: string;
  txFetching: string;
  txConsensus: string;
  txFinalized: string;
  txFailed: string;
  statusSubtitles: Record<string, string>;
  statusShort: Record<string, string>;
}

export const DICTIONARY: Record<Locale, ChorusDict> = {
  en: {
    brandSub: "DAO CONSTITUTION & VETO PROTOCOL",
    chainLive: "STUDIONET 61999 // LIVE",
    chainSandbox: "STUDIONET 61999 // SANDBOX",
    chainSyncing: "SYNCING GENVM",
    chainOffline: "RPC RETRY",
    connectWallet: "CONNECT WALLET",
    newProposalBtn: "PROPOSE",
    proposalSlabPrefix: "PROPOSED UPGRADE",
    charterSlabPrefix: "DAO CONSTITUTIONAL CHARTER",
    carouselTitle: "PROPOSAL ROTARY CAROUSEL",
    filamentHint: "HOVER CLAUSES TO TRACE CROSS-DOCUMENT LEGAL FILAMENTS",
    whaleToggleLabel: "WHALE BREACH DEMO",
    whaleToggleActive: "BREACH ACTIVE",
    runAuditBtn: "TRIGGER CONSTITUTIONAL AUDIT",
    rerunAuditBtn: "RE-RUN CROSS-DOC AUDIT",
    auditingBtn: "SILK CONSENSUS CONVERGING...",
    connectToAuditBtn: "CONNECT WALLET TO AUDIT",
    sandboxAuditBtn: "RUN CONSTITUTIONAL SILK AUDIT",
    statusConsolidating: "STATUS // CONSOLIDATING CONSENSUS",
    statusFinalized: "STATUS // FINALIZED ON-CHAIN",
    escrowBackedLabel: "GOVERNANCE PERMIT ELIGIBILITY",
    complianceScoreLabel: "COMPLIANCE",
    justificationLabel: "OPTIMISTIC DEMOCRACY RULING",
    sourceVerified: "BOTH SOURCE SNAPSHOTS VERIFIED",
    sourcePending: "AWAITING CONSTITUTIONAL REVIEW",
    audioOn: "Harmonic Silk Audio On",
    audioOff: "Harmonic Silk Audio Muted",
    drawerTitle: "SUBMIT GOVERNANCE PROPOSAL",
    drawerSub: "Anchor live Proposal & DAO Charter HTTPS URLs for semantic review.",
    fieldTitle: "Proposal Title",
    fieldProposer: "Proposer Identity",
    fieldBudget: "Treasury Allocation",
    fieldArticle: "Target Constitutional Article",
    fieldProposalUrl: "Pinned proposal URL (optional with inline text)",
    fieldCharterUrl: "Active charter source",
    fieldRationale: "Executive Summary",
    submitProposalBtn: "ANCHOR PROPOSAL ON-CHAIN",
    submittingBtn: "ANCHORING TO STUDIONET...",
    sandboxHint:
      "Sandbox preview. Proposal data stays in this browser session.",
    walletTitle: "GOVERNANCE SIGNER WALLET",
    walletSub: "EIP-6963 Auto-Discovery · StudioNet 61999",
    detectedWallets: "DETECTED PROVIDERS",
    noWalletMsg:
      "No browser EVM wallet detected. Install MetaMask, Rabby, OKX, or Bitget Wallet to sign live StudioNet audits.",
    disconnect: "DISCONNECT",
    switchStudioNet: "SWITCH TO STUDIONET (61999)",
    gaslessHint: "NETWORK FEES USE STUDIONET TEST GEN",
    txSwitching: "Switching wallet to StudioNet (61999)...",
    txSign: "Confirm signature in wallet...",
    txSubmitted: "Proposal transaction broadcast to StudioNet...",
    txFetching: "Validators fetching live Proposal & Charter URLs...",
    txConsensus: "Consensus in progress. Waiting for finality…",
    txFinalized: "Finalized successfully. Chain state verified.",
    txFailed: "Transaction rejected or contract reverted.",
    statusSubtitles: {
      PENDING: "PENDING (AWAITING CONSTITUTIONAL REVIEW)",
      COMPLIANT: "COMPLIANT (CONSTITUTIONALLY VERIFIED)",
      AMENDMENT: "AMENDED (TIMELOCK REVISION REQUIRED)",
      VETOED: "VETOED (CONSTITUTIONAL BREACH DETECTED)",
    },
    statusShort: {
      PENDING: "PENDING",
      COMPLIANT: "COMPLIANT",
      AMENDMENT: "AMENDED",
      VETOED: "VETOED",
    },
  },
  zh: {
    brandSub: "DAO 宪法守护与违宪否决协议",
    chainLive: "STUDIONET 61999 // 链上实时",
    chainSandbox: "STUDIONET 61999 // 演练沙盒",
    chainSyncing: "正在同步链上状态",
    chainOffline: "节点重连中",
    connectWallet: "连接钱包",
    newProposalBtn: "提交提案",
    proposalSlabPrefix: "待审治理提案",
    charterSlabPrefix: "DAO 宪章原文",
    carouselTitle: "PROPOSAL ROTARY CAROUSEL // 提案旋转剧场",
    filamentHint: "悬停或点击任意条款，实时连线追踪跨文档法理冲突光丝",
    whaleToggleLabel: "巨鲸越权演示",
    whaleToggleActive: "越权违宪中",
    runAuditBtn: "发起链上合宪性共识审查",
    rerunAuditBtn: "重新双源抓网复审",
    auditingBtn: "粒子丝绸共识谐振收敛中...",
    connectToAuditBtn: "连接钱包发起链上合宪审查",
    sandboxAuditBtn: "执行跨文档合宪性审查",
    statusConsolidating: "STATUS // 共识收敛中",
    statusFinalized: "STATUS // 链上已终裁",
    escrowBackedLabel: "治理许可资格",
    complianceScoreLabel: "合宪分",
    justificationLabel: "乐观民主法理裁决意见",
    sourceVerified: "两份原文快照已核验",
    sourcePending: "等待合宪性审查",
    audioOn: "丝绸谐振声效已开",
    audioOff: "丝绸谐振声效静音",
    drawerTitle: "提交新 DAO 治理提案",
    drawerSub: "同时锚定公开提案链接与 DAO 宪章链接，由 AI 共识自动比对。",
    fieldTitle: "提案标题",
    fieldProposer: "提案发起方",
    fieldBudget: "申请国库预算",
    fieldArticle: "关联宪章章节",
    fieldProposalUrl: "实时提案全文链接 (https://)",
    fieldCharterUrl: "当前宪章来源",
    fieldRationale: "提案核心摘要",
    submitProposalBtn: "写入提案上链",
    submittingBtn: "正在写入 STUDIONET...",
    sandboxHint:
      "沙盒演练，提案仅在当前浏览器会话保存。",
    walletTitle: "治理签名钱包",
    walletSub: "EIP-6963 自动发现 · StudioNet 61999",
    detectedWallets: "已检测浏览器钱包",
    noWalletMsg:
      "未检测到 EVM 钱包插件。请安装 MetaMask、Rabby、OKX 或 Bitget 钱包以签署真实链上审查。",
    disconnect: "断开连接",
    switchStudioNet: "一键切换 STUDIONET (61999)",
    gaslessHint: "网络费用使用 STUDIONET 测试 GEN",
    txSwitching: "正在切换钱包至 StudioNet (61999)...",
    txSign: "请在钱包弹窗中确认签名...",
    txSubmitted: "交易已广播至 GenLayer StudioNet...",
    txFetching: "验证者正在实时抓取提案与宪章双源网页...",
    txConsensus: "共识中，等待最终确认…",
    txFinalized: "交易已最终确认并读回链上状态。",
    txFailed: "交易被拒绝或合约执行回滚。",
    statusSubtitles: {
      PENDING: "待审查（等待跨文档合宪共识）",
      COMPLIANT: "合宪通过（已核验无宪章冲突）",
      AMENDMENT: "需修订（触及时间锁合规边界）",
      VETOED: "违宪否决（检测到严重宪章违规）",
    },
    statusShort: {
      PENDING: "待审查",
      COMPLIANT: "合宪通过",
      AMENDMENT: "需修订",
      VETOED: "违宪否决",
    },
  },
};
