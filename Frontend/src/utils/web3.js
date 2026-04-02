import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import RefugeeSystemJSON from '../contracts/RefugeeSystem.json';

const { address: CONTRACT_ADDRESS, abi: CONTRACT_ABI } = RefugeeSystemJSON;

const Web3Context = createContext({
  provider: null,
  signer: null,
  contract: null,
  readContract: null,
  account: null,
  connectWallet: async () => {},
  isConnected: false,
});

export function Web3Provider({ children }) {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [readContract, setReadContract] = useState(null);
  const [account, setAccount] = useState(null);

  // Set up read-only contract once on mount
  useEffect(() => {
    if (!window.ethereum) return;

    const browserProvider = new ethers.BrowserProvider(window.ethereum);
    setProvider(browserProvider);

    const roContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, browserProvider);
    setReadContract(roContract);
  }, []);

  // Listen for account changes
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = (accounts) => {
      if (accounts.length === 0) {
        // User disconnected
        setSigner(null);
        setContract(null);
        setAccount(null);
      } else {
        setAccount(accounts[0]);
        // Re-acquire signer for the new account
        const browserProvider = new ethers.BrowserProvider(window.ethereum);
        browserProvider.getSigner().then((newSigner) => {
          setSigner(newSigner);
          setContract(new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, newSigner));
        });
      }
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    return () => {
      window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
    };
  }, []);

  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      throw new Error('MetaMask is not installed. Please install MetaMask to use this DApp.');
    }

    const browserProvider = new ethers.BrowserProvider(window.ethereum);
    await browserProvider.send('eth_requestAccounts', []);

    const newSigner = await browserProvider.getSigner();
    const connectedAccount = await newSigner.getAddress();
    const roContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, browserProvider);
    const rwContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, newSigner);

    setProvider(browserProvider);
    setSigner(newSigner);
    setContract(rwContract);
    setReadContract(roContract);
    setAccount(connectedAccount);
  }, []);

  const isConnected = account !== null;

  return (
    <Web3Context.Provider value={{ provider, signer, contract, readContract, account, connectWallet, isConnected }}>
      {children}
    </Web3Context.Provider>
  );
}

export function useWeb3() {
  return useContext(Web3Context);
}

export { Web3Context };
