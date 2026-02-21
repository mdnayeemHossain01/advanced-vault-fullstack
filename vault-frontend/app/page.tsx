"use client";
import { useState } from "react";

export default function Home() {
  // --- States ---
  const [masterPassword, setMasterPassword] = useState("");
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [savedServices, setSavedServices] = useState<string[]>([]);
  
  // Retrieve States
  const [serviceToGet, setServiceToGet] = useState("");
  const [retrievedPassword, setRetrievedPassword] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  // Save States
  const [serviceToSave, setServiceToSave] = useState("");
  const [customPassword, setCustomPassword] = useState("");
  const [saveStatusMessage, setSaveStatusMessage] = useState("");

  // --- Handlers ---
  const fetchServices = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/passwords/list");
      const data = await response.json();
      if (response.ok) {
        setSavedServices(data.services);
      }
    } catch (error) {
      console.error("Could not fetch services");
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsUnlocked(true);
    fetchServices(); // Grab the list immediately when unlocked!
  };

  const handleRetrieve = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage("Unlocking...");
    setRetrievedPassword("");
    
    try {
      const response = await fetch("http://localhost:5000/api/passwords/get", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ masterPassword, service: serviceToGet })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setRetrievedPassword(data.password);
        setStatusMessage("Success!");
      } else {
        setStatusMessage(data.error);
      }
    } catch (error) {
      setStatusMessage("Error: Node server unreachable.");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveStatusMessage("Securing...");
    
    try {
      const response = await fetch("http://localhost:5000/api/passwords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          masterPassword, 
          service: serviceToSave,
          password: customPassword 
        })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setSaveStatusMessage(data.generatedPassword ? `Success! Auto-generated: ${data.generatedPassword}` : "Success! Custom password secured.");
        setServiceToSave("");
        setCustomPassword("");
        fetchServices(); // Refresh the list so the new service shows up!
      } else {
        setSaveStatusMessage(data.error);
      }
    } catch (error) {
      setSaveStatusMessage("Error: Node server unreachable.");
    }
  };

  // --- UI: LOGIN SCREEN ---
  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
          <h1 className="text-3xl font-bold text-center mb-2 text-gray-800">Advanced Vault</h1>
          <p className="text-center text-gray-500 mb-6">Enter your master password to unlock.</p>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              value={masterPassword}
              onChange={(e) => setMasterPassword(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-md text-black focus:ring-2 focus:ring-blue-500 focus:outline-none"
              placeholder="Enter password..."
              required
            />
            <button type="submit" className="w-full py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 font-medium">
              Unlock Vault
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- UI: DASHBOARD SCREEN ---
  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="bg-white p-6 rounded-lg shadow-md flex justify-between items-center border-b-4 border-gray-800">
          <h1 className="text-3xl font-bold text-gray-800">Vault Dashboard</h1>
          <button 
            onClick={() => { setIsUnlocked(false); setMasterPassword(""); setRetrievedPassword(""); }}
            className="text-sm px-4 py-2 bg-red-100 text-red-700 rounded-md hover:bg-red-200 font-medium"
          >
            Lock Vault
          </button>
        </div>

        {/* My Vault (The New List Section!) */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-3 text-gray-800">My Vault</h2>
          {savedServices.length === 0 ? (
            <p className="text-gray-500 text-sm">Your vault is empty. Add a service below!</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {savedServices.map((service, index) => (
                <button
                  key={index}
                  onClick={() => setServiceToGet(service)}
                  className="px-4 py-2 bg-gray-100 hover:bg-blue-100 border border-gray-300 rounded-full text-sm font-medium text-gray-700 hover:text-blue-700 transition-colors"
                >
                  {service}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Action Grids */}
        <div className="grid md:grid-cols-2 gap-6">
          
          {/* Retrieve Password */}
          <div className="bg-white p-6 rounded-lg shadow-md border-t-4 border-blue-500">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">Retrieve Password</h2>
            <form onSubmit={handleRetrieve} className="space-y-4">
              <input
                type="text"
                value={serviceToGet}
                onChange={(e) => setServiceToGet(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md text-black focus:ring-2 focus:ring-blue-500 focus:outline-none"
                placeholder="Click a tag above or type here..."
                required
              />
              <button type="submit" className="w-full py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 font-medium">
                Fetch Password
              </button>
            </form>

            {statusMessage && (
              <p className={`mt-4 text-sm font-medium ${statusMessage === 'Success!' ? 'text-green-600' : 'text-red-600'}`}>
                {statusMessage}
              </p>
            )}

            {retrievedPassword && (
              <div className="mt-2 p-3 bg-gray-50 border border-gray-200 rounded-md flex justify-between items-center">
                <span className="font-mono text-lg text-black">{retrievedPassword}</span>
                <button onClick={() => navigator.clipboard.writeText(retrievedPassword)} className="text-sm text-blue-600 hover:underline">
                  Copy
                </button>
              </div>
            )}
          </div>

          {/* Add/Generate Password */}
          <div className="bg-white p-6 rounded-lg shadow-md border-t-4 border-green-500">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">Add New Service</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <input
                type="text"
                value={serviceToSave}
                onChange={(e) => setServiceToSave(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md text-black focus:ring-2 focus:ring-green-500 focus:outline-none"
                placeholder="Service Name (e.g., GitHub)"
                required
              />
              <input
                type="text"
                value={customPassword}
                onChange={(e) => setCustomPassword(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md text-black focus:ring-2 focus:ring-green-500 focus:outline-none"
                placeholder="Password (Leave blank to auto-generate)"
              />
              <button type="submit" className="w-full py-2 px-4 rounded-md text-white bg-green-600 hover:bg-green-700 font-medium">
                Secure Password
              </button>
            </form>
            {saveStatusMessage && (
              <p className={`mt-4 text-sm font-medium ${saveStatusMessage.includes('Success') ? 'text-green-600' : 'text-red-600'}`}>
                {saveStatusMessage}
              </p>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}