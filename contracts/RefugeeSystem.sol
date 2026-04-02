// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

contract RefugeeSystem {

    struct Refugee {
        uint id;
        string name;
        string country;
        string dateOfBirth;
        string gender;
        string contactNumber;
        string status;
        bool exists;
    }

    struct Aid {
        uint refugeeId;
        string aidType;
        string description;
        uint timestamp;
    }

    struct Document {
        bytes32 hash;
        string docType;   // e.g. "Passport", "Birth Certificate"
        uint timestamp;
    }

    mapping(uint => Refugee) public refugees;
    mapping(uint => Aid[]) public aidRecords;
    mapping(uint => Document[]) public documents;

    uint public refugeeCount;
    uint public totalAidCount;

    // ── Refugee ──────────────────────────────────────────────────────────────

    function addRefugee(
        string memory _name,
        string memory _country,
        string memory _dateOfBirth,
        string memory _gender,
        string memory _contactNumber,
        string memory _status
    ) public {
        refugeeCount++;
        refugees[refugeeCount] = Refugee(
            refugeeCount, _name, _country,
            _dateOfBirth, _gender, _contactNumber, _status, true
        );
    }

    function verifyRefugee(uint _id) public view returns (bool) {
        return refugees[_id].exists;
    }

    // ── Aid ──────────────────────────────────────────────────────────────────

    function distributeAid(uint _id, string memory _aidType, string memory _description) public {
        require(refugees[_id].exists, "Refugee does not exist");
        aidRecords[_id].push(Aid(_id, _aidType, _description, block.timestamp));
        totalAidCount++;
    }

    function getAidCount(uint _id) public view returns (uint) {
        return aidRecords[_id].length;
    }

    // ── Documents ────────────────────────────────────────────────────────────

    /// Store a document hash for a refugee.
    /// @param _id       Refugee ID
    /// @param _hash     keccak256 hash of the document (bytes32)
    /// @param _docType  Human-readable document type label
    function addDocument(uint _id, bytes32 _hash, string memory _docType) public {
        require(refugees[_id].exists, "Refugee does not exist");
        documents[_id].push(Document(_hash, _docType, block.timestamp));
    }

    /// Verify whether a given hash matches any stored document for a refugee.
    /// @return found  true if the hash exists in the refugee's document list
    /// @return index  index of the matching document (0 if not found)
    function verifyDocument(uint _id, bytes32 _hash) public view returns (bool found, uint index) {
        Document[] storage docs = documents[_id];
        for (uint i = 0; i < docs.length; i++) {
            if (docs[i].hash == _hash) {
                return (true, i);
            }
        }
        return (false, 0);
    }

    function getDocumentCount(uint _id) public view returns (uint) {
        return documents[_id].length;
    }
}
