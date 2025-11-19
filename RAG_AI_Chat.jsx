import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Send, Loader2, Link, User, Brain } from 'lucide-react';

// IMPORTANT: Replace this placeholder with the Web App URL generated from the GAS_Setup_Guide.md
// Example: https://script.google.com/macros/s/AKfycbz_XXXXXXXXXXXX/exec
const APPS_SCRIPT_WEB_APP_URL = "YOUR_GAS_WEB_APP_URL_HERE";
const MAX_PROMPT_LENGTH = 500;

// Component for displaying a single message (User or AI)
const MessageBubble = ({ message }) => {
  const isUser = message.role === 'user';
  const bubbleClasses = isUser
    ? 'bg-blue-600 text-white rounded-bl-xl ml-auto'
    : 'bg-gray-100 text-gray-800 rounded-tr-xl';

  const icon = isUser ? <User className="w-5 h-5 text-blue-200" /> : <Brain className="w-5 h-5 text-gray-500" />;

  return (
    <div className={`flex mb-4 max-w-[80%] ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex items-start p-3 shadow-md rounded-2xl ${bubbleClasses}`}>
        <div className={`flex-shrink-0 ${isUser ? 'order-2 ml-3' : 'order-1 mr-3'}`}>
          <div className="p-1 rounded-full bg-white bg-opacity-20">{icon}</div>
        </div>
        <div className={`flex-grow ${isUser ? 'order-1' : 'order-2'}`}>
          <p className="text-sm sm:text-base whitespace-pre-wrap">{message.text}</p>
          
          {/* Display Sources for AI messages */}
          {message.sources && message.sources.length > 0 && (
            <div className="mt-2 pt-2 border-t border-gray-300 border-opacity-50 text-xs sm:text-sm">
              <p className={`font-semibold mb-1 ${isUser ? 'text-blue-200' : 'text-gray-600'}`}>Sources:</p>
              <ul className="list-disc pl-5 space-y-1">
                {message.sources.slice(0, 3).map((source, index) => (
                  <li key={index}>
                    <a 
                      href={source.uri} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-xs sm:text-sm underline hover:text-blue-400 flex items-center"
                    >
                      <Link className="w-3 h-3 mr-1 inline-block" />
                      {source.title.substring(0, 50) + (source.title.length > 50 ? '...' : '')}
                    </a>
                  </li>
                ))}
                {message.sources.length > 3 && (
                    <li className='text-xs sm:text-sm text-gray-500'>
                        + {message.sources.length - 3} more source(s)
                    </li>
                )}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


// Main Application Component
const App = () => {
  const [prompt, setPrompt] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Scroll to the bottom of the chat window when history updates
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  const welcomeMessage = {
    role: 'ai',
    text: "Hello! I'm a RAG-powered assistant. Ask me anything, and I will use Google Search to provide a grounded, up-to-date answer with citations.",
    sources: [],
  };

  useEffect(() => {
    setChatHistory([welcomeMessage]);
  }, []); // Run only once on mount

  const handleSend = useCallback(async () => {
    if (!prompt.trim() || isLoading || APPS_SCRIPT_WEB_APP_URL === "YOUR_GAS_WEB_APP_URL_HERE") {
      if (APPS_SCRIPT_WEB_APP_URL === "YOUR_GAS_WEB_APP_URL_HERE") {
        alert("Configuration Error: Please update APPS_SCRIPT_WEB_APP_URL in the code file using the Setup Guide.");
      }
      return;
    }

    setIsLoading(true);
    const newHistory = [...chatHistory, { role: 'user', text: prompt.trim() }];
    setChatHistory(newHistory);
    setPrompt('');

    try {
      const response = await fetch(APPS_SCRIPT_WEB_APP_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: prompt.trim() }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      const aiMessage = {
        role: 'ai',
        text: data.success ? data.text : `Error: ${data.text}`,
        sources: data.sources || [],
      };

      setChatHistory(prev => [...prev, aiMessage]);

    } catch (error) {
      console.error('Error fetching RAG response:', error);
      const errorMessage = {
        role: 'ai',
        text: `Sorry, an internal error occurred: ${error.message}. Please check the Apps Script logs.`,
        sources: [],
      };
      setChatHistory(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [prompt, isLoading, chatHistory]);

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center p-4 font-sans antialiased">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
        body { font-family: 'Inter', sans-serif; }
      `}</style>

      <div className="w-full max-w-3xl flex flex-col h-[90vh] bg-white rounded-xl shadow-2xl overflow-hidden">
        
        {/* Header */}
        <header className="p-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white shadow-lg">
          <h1 className="text-xl font-bold flex items-center">
            <Brain className="w-6 h-6 mr-2" />
            Gemini RAG Chatbot (Apps Script Backend)
          </h1>
          <p className="text-sm opacity-80 mt-1">Grounded answers powered by Gemini and Google Search.</p>
        </header>

        {/* Chat Area */}
        <div className="flex-grow p-4 overflow-y-auto space-y-4">
          {chatHistory.map((message, index) => (
            <MessageBubble key={index} message={message} />
          ))}
          
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 text-gray-700 rounded-2xl rounded-tl-none p-3 shadow-md">
                <div className="flex items-center space-x-2">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                  <span className="text-sm italic">AI is thinking and searching...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 border-t border-gray-200 bg-white">
          <div className="relative flex items-end rounded-xl shadow-inner border border-gray-300">
            <textarea
              className="w-full resize-none p-3 pr-16 bg-transparent text-gray-800 focus:outline-none placeholder-gray-500 rounded-xl"
              rows="2"
              placeholder="Ask a question..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value.substring(0, MAX_PROMPT_LENGTH))}
              onKeyDown={handleKeyPress}
              disabled={isLoading}
            />
            <div className="absolute right-0 bottom-0 p-2 flex items-center">
                <span className={`text-xs mr-2 ${prompt.length > MAX_PROMPT_LENGTH * 0.9 ? 'text-red-500' : 'text-gray-400'}`}>
                    {prompt.length}/{MAX_PROMPT_LENGTH}
                </span>
                <button
                    onClick={handleSend}
                    disabled={isLoading || !prompt.trim() || APPS_SCRIPT_WEB_APP_URL === "YOUR_GAS_WEB_APP_URL_HERE"}
                    className={`p-3 rounded-full transition-all duration-300 shadow-lg 
                                ${isLoading || !prompt.trim() || APPS_SCRIPT_WEB_APP_URL === "YOUR_GAS_WEB_APP_URL_HERE"
                                    ? 'bg-gray-400 cursor-not-allowed'
                                    : 'bg-blue-600 hover:bg-blue-700 active:scale-95'
                                }`}
                    title="Send Message"
                >
                    <Send className="w-5 h-5 text-white" />
                </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;