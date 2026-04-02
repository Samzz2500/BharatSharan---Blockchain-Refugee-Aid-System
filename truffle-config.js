module.exports = {
  networks: {
    ganache: {
      host: "127.0.0.1",     // Localhost
      port: 7545,            // Ganache port
      network_id: "*",       // Match any network id
      gas: 8000000,          // 🔥 Increased gas limit
      gasPrice: 20000000000  // 20 gwei
    }
  },

  mocha: {
    // timeout: 100000
  },

  compilers: {
    solc: {
      version: "0.8.17",     // Solidity version
      settings: {
        optimizer: {
          enabled: true,
          runs: 200
        }
      }
    }
  }
};