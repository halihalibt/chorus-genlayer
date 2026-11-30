import { createAccount, createClient, generatePrivateKey } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { TransactionHashVariant } from "genlayer-js/types";
import { createHash } from "node:crypto";
import { readFile, writeFile, rename } from "node:fs/promises";
import { resolve } from "node:path";

const rpc = "https://studio.genlayer.com/api";
const root = new URL("../../", import.meta.url);
const path = (name) => new URL(name, root);
const client = (account) => createClient({ chain: studionet, endpoint: rpc, account });
const reader = client();
const chain = await reader.request({ method: "eth_chainId", params: [] });
if (Number(chain) !== 61999) throw Error("Unexpected chain");
const walletFile = process.env.CHORUS_WALLET_FILE;
if (!walletFile) throw Error("Set CHORUS_WALLET_FILE to a private path for development test wallets.");
const readJson = async (file, fallback) => {
  try { return JSON.parse(await readFile(file, "utf8")); }
  catch (error) { if (error.code === "ENOENT") return fallback; throw error; }
};
let keys = await readJson(resolve(walletFile), null);
if (!keys) {
  keys = [generatePrivateKey(), generatePrivateKey()];
  await writeFile(resolve(walletFile), JSON.stringify(keys), { mode: 0o600, flag: "wx" });
}
const [governor, proposer] = keys.map((key) => createAccount(key));
const output = path("evidence/studionet.json");
const ledger = await readJson(output, {
  chain_id: 61999, rpc, sdk: "genlayer-js 2.2.0", origin: "SDK with temporary StudioNet test wallets", transactions: {},
});
const save = async () => {
  const staging = path("evidence/studionet.tmp");
  await writeFile(staging, JSON.stringify(ledger, (_, value) =>
    typeof value === "bigint" ? value.toString() : value, 2) + "\n");
  await rename(staging, output);
};
const read = (functionName, args = []) => reader.readContract({
  address: ledger.contract, functionName, args, jsonSafeReturn: true,
  transactionHashVariant: TransactionHashVariant.LATEST_FINAL,
});
const sha = (value) => createHash("sha256").update(value).digest("hex");
async function send(label, signer, submit) {
  const tx = ledger.transactions[label] ??= { signer: signer.address };
  if (tx.signer !== signer.address) throw Error("Use the same StudioNet wallet file to resume.");
  if (!tx.hash) {
    const sender = client(signer);
    const { distribution, feeValue } = await sender.estimateTransactionFees();
    if (feeValue > 200_000_000_000_000_000n) throw Error("Unexpected StudioNet test fee.");
    if (await sender.getBalance({ address: signer.address }) < feeValue) {
      await sender.request({ method: "sim_fundAccount", params: [signer.address, "1000000000000000000"] });
    }
    try {
      tx.hash = await submit(sender, { distribution, feeValue });
    } catch (error) {
      tx.submission_errors ??= [];
      tx.submission_errors.push(String(error.message ?? error));
      await save();
      throw error;
    }
    await save();
    console.log(label, tx.hash);
  }
  for (let i = 0; i < 150; i++) {
    let receipt;
    try { receipt = await reader.getTransaction({ hash: tx.hash }); }
    catch (error) { console.log(label, "receipt lookup retry", i); }
    const phase = receipt?.statusName ?? receipt?.status_name;
    if (["FINALIZED","UNDETERMINED","CANCELED","VALIDATORS_TIMEOUT","LEADER_TIMEOUT"].includes(phase)) {
      tx.receipt = receipt;
      await save();
      const execution = receipt.txExecutionResultName;
      const consensus = receipt.resultName ?? receipt.result_name;
      console.log(label, phase, execution, consensus);
      if (phase !== "FINALIZED" || !["FINISHED_WITH_RETURN","SUCCESS"].includes(execution) ||
          !["AGREE","MAJORITY_AGREE","UNANIMOUS_AGREE"].includes(consensus)) {
        throw Error(label + " did not finalize successfully");
      }
      return receipt;
    }
    await new Promise((done) => setTimeout(done, 3500));
  }
  throw Error(label + " is pending. Resume with the same wallet file.");
}
const write = (label, signer, functionName, args) => send(label, signer, (sender, fees) =>
  sender.writeContract({ address: ledger.contract, functionName, args, value: 0n, fees }));
const charter = (await readFile(path("fixtures/charter.md"), "utf8")).trim();
const article = "Article IV: Treasury dispatch";
const command = process.argv[2];
if (command === "deploy") {
  const code = await readFile(path("contracts/chorus_constitutional_guard.py"), "utf8");
  const digest = sha(code);
  if (ledger.source_sha256 && ledger.source_sha256 !== digest) throw Error("Contract source differs from deployment.");
  ledger.source_sha256 = digest;
  const receipt = await send("deploy", governor, (sender, fees) =>
    sender.deployContract({ code, args: [article, "", charter], fees }));
  ledger.contract = receipt.data?.contract_address ?? receipt.recipient ?? receipt.to_address;
  if (!/^0x[0-9a-f]{40}$/i.test(ledger.contract ?? "")) throw Error("Missing deployment address");
  const bytes = receipt.data?.contract_code;
  if (typeof bytes !== "string" || sha(Buffer.from(bytes, "base64")) !== digest) {
    throw Error("Deployment source bytes differ.");
  }
  ledger.charter = await read("get_charter");
  if (ledger.charter.inline !== charter || ledger.charter.governor.toLowerCase() !== governor.address.toLowerCase()) {
    throw Error("Unexpected finalized charter");
  }
  await save();
  console.log("Contract", ledger.contract);
} else if (command === "verify") {
  if (!ledger.contract) throw Error("A recorded deployment is required.");
  const cases = await readJson(path("fixtures/proposals.json"), []);
  ledger.readback ??= {};
  for (const [index, item] of cases.entries()) {
    const requestId = (index + 1).toString(16).padStart(32, "0");
    await write("create-" + index, proposer, "create_proposal", [
      item.title, "Protocol research desk", item.budget, article, "", "",
      "Treasury dispatch review.", requestId, item.text,
    ]);
    const row = await read("get_dispatch", [proposer.address, requestId]);
    if (item.expected !== "PENDING") {
      await write("evaluate-" + index, proposer, "evaluate_proposal", [row.proposal_id]);
    }
    const reviewed = await read("get_proposal", [row.proposal_id]);
    ledger.readback[row.proposal_id] = reviewed;
    await save();
    if (reviewed.status !== item.expected) throw Error("Unexpected ruling for " + row.proposal_id);
    if (item.expected !== "PENDING" &&
        (reviewed.proposal_sha256 !== sha(item.text) || reviewed.charter_sha256 !== sha(charter)
        || !item.text.includes(reviewed.disputed_clause) || !charter.includes(reviewed.violated_charter_clause)
        || reviewed.audit_runs !== 1)) throw Error("Invalid ruling evidence.");
    if (item.expected === "COMPLIANT") {
      await write("consume-" + index, governor, "consume_permit", [row.proposal_id, reviewed.proposal_sha256]);
      ledger.readback[row.proposal_id] = await read("get_proposal", [row.proposal_id]);
      if (!ledger.readback[row.proposal_id].permit_used) throw Error("Permit consumption missing.");
      await save();
    }
    console.log(row.proposal_id, reviewed.status);
  }
  ledger.stats = await read("get_protocol_stats");
  await save();
} else {
  throw Error("Use deploy or verify");
}
