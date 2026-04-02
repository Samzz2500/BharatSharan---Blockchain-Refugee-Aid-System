let web3;
let contract;

const contractAddress = "0xDf4D9d48c776f19558F408490a10BA6eAC8B6ceE";

const abi = [
  {
    "inputs": [{"internalType":"string","name":"_name","type":"string"},{"internalType":"string","name":"_country","type":"string"}],
    "name":"addRefugee",
    "outputs":[],
    "stateMutability":"nonpayable",
    "type":"function"
  },
  {
    "inputs":[{"internalType":"uint256","name":"_id","type":"uint256"}],
    "name":"verifyRefugee",
    "outputs":[{"internalType":"bool","name":"","type":"bool"}],
    "stateMutability":"view",
    "type":"function"
  },
  {
    "inputs":[{"internalType":"uint256","name":"_id","type":"uint256"},{"internalType":"string","name":"_aidType","type":"string"}],
    "name":"distributeAid",
    "outputs":[],
    "stateMutability":"nonpayable",
    "type":"function"
  }
];

async function connectWallet() {
  if (window.ethereum) {
    web3 = new Web3(window.ethereum);
    await window.ethereum.request({ method: "eth_requestAccounts" });

    const accounts = await web3.eth.getAccounts();
    document.getElementById("account").innerText = accounts[0];

    contract = new web3.eth.Contract(abi, contractAddress);
  } else {
    alert("Install MetaMask");
  }
}

async function addRefugee() {
  const name = document.getElementById("name").value;
  const country = document.getElementById("country").value;

  const accounts = await web3.eth.getAccounts();

  await contract.methods.addRefugee(name, country).send({ from: accounts[0] });

  alert("Refugee Registered!");
}

async function verifyRefugee() {
  const id = document.getElementById("verifyId").value;

  const result = await contract.methods.verifyRefugee(id).call();

  document.getElementById("verifyResult").innerText =
    result ? "✅ Verified" : "❌ Not Found";
}

async function giveAid() {
  const id = document.getElementById("aidId").value;
  const aid = document.getElementById("aidType").value;

  const accounts = await web3.eth.getAccounts();

  await contract.methods.distributeAid(id, aid).send({ from: accounts[0] });

  alert("Aid Distributed!");
}