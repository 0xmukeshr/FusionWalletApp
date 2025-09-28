import React, { useEffect, useState } from "react";
import { Shield, Code, Link, Lock, Settings2Icon, User } from "lucide-react";
import { motion } from "framer-motion";
import { useWallet } from "../context/WalletContext";
import Profile from "./Profile";
import NamePreferences from "./NamePreferences"; // Add this import

// Mock transaction data - in a real app, this would come from the blockchain
const GeneralSettings = [
  {
    id: "1",
    type: "Preferences",
    icon: <Settings2Icon />,
  },
  {
    id: "2",
    type: "Security & Recovery",
    icon: <Shield />,
  },
  {
    id: "3",
    type: "Privacy",
    icon: <Lock />,
  },
  {
    id: "4",
    type: "Authorized dapps",
    icon: <Link />,
  },
  {
    id: "5",
    type: "Advanced settings",
    icon: <Code />,
  },
];

export default function SettingsList() {
  const { ethAddress } = useWallet();
  const [address, setAddress] = useState("");
  const [showProfile, setShowProfile] = useState(false);
  const [showNamePreferences, setShowNamePreferences] = useState(false); // Add this state

  useEffect(() => {
    setAddress(ethAddress || "");
  }, [ethAddress]);

  return (
    <div className="flex flex-col gap-4 overflow-hidden">
      <h2 className="text-md font-semibold text-white">Account settings</h2>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="flex flex-col gap-2"
      >
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex items-center justify-between rounded-lg border border-neutral-800 bg-background-light p-3 cursor-pointer"
          onClick={() => setShowProfile(true)}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full">
              <User />
            </div>
            <div>
              Ethereum
              <div className="font-medium text-white">
                {address ? `${address.slice(0, 7)}...${address.slice(-6)}` : ""}
              </div>
            </div>
          </div>
        </motion.div>


        {showProfile && <Profile onClose={() => setShowProfile(false)} />}
      </motion.div>

      <h2 className="text-md font-semibold text-white">
        General Account settings
      </h2>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="flex flex-col gap-2"
      >
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex items-center justify-between rounded-lg border border-neutral-800 bg-background-light p-3 cursor-pointer"
          onClick={() => setShowNamePreferences(true)} // Add click handler
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full">
              <Settings2Icon />
            </div>
            <div>
              <div className="font-medium text-white">Name preferences</div>
            </div>
          </div>
        </motion.div>

        {/* Add the NamePreferences component */}
        {showNamePreferences && (
          <NamePreferences onClose={() => setShowNamePreferences(false)} />
        )}
      </motion.div>
    </div>
  );
}