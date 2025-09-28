import { useState, useEffect } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

export default function NameRegistration() {
  const navigate = useNavigate();
  
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showContinue, setShowContinue] = useState(true);

  // Clear error when name changes
  useEffect(() => {
    setError(null);
  }, [name]);

  // Validate domain name
  const validateName = (inputName: string): string | null => {
    if (!inputName.trim()) {
      return 'Please enter a name';
    }
    
    if (inputName.length < 3) {
      return 'Name must be at least 3 characters long';
    }
    
    if (inputName.length > 20) {
      return 'Name must be 20 characters or less';
    }
    
    // Check for valid characters (alphanumeric and hyphens, no spaces)
    if (!/^[a-z0-9-]+$/.test(inputName)) {
      return 'Name can only contain letters, numbers, and hyphens';
    }
    
    // Can't start or end with hyphen
    if (inputName.startsWith('-') || inputName.endsWith('-')) {
      return 'Name cannot start or end with a hyphen';
    }
    
    return null;
  };

  const proceedToNext = () => {
    const validationError = validateName(name.trim().toLowerCase());
    if (validationError) {
      setError(validationError);
      return;
    }
    
    // Since name service is disabled, just store the name and continue
    localStorage.setItem('selectedDomainName', `${name.trim().toLowerCase()}.fluid`);
    navigate('/backup', { 
      state: { 
        domainName: name.trim().toLowerCase() 
      } 
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      proceedToNext();
    }
  };

  // Get the current error to display
  const displayError = error;

  return (
    <div className="flex h-full flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md space-y-6"
      >
        <div className="text-center">
          <h1 className="mb-2 text-2xl font-semibold text-white">
            Choose Your Wallet Name
          </h1>
          <p className="text-sm text-neutral-400">
            This will be your unique identifier on the network
          </p>
        </div>

        <div className="space-y-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Enter your unique name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyPress={handleKeyPress}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-900 p-3 text-white placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            
          </div>

          {/* Error messages */}
          <AnimatePresence>
            {displayError && (
              <motion.p
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="text-sm text-red-500"
              >
                {displayError}
              </motion.p>
            )}
          </AnimatePresence>


          {/* Action button */}
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={proceedToNext}
            disabled={!name.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 p-3 font-medium text-white transition hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Continue with "{name.trim().toLowerCase() || 'your-name'}.fluid"
            <ArrowRight size={18} />
          </motion.button>

        </div>
      </motion.div>
    </div>
  );
}