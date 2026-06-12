"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";

// Load background client-side only to prevent hydration issues
const AnimatedPatternBackground = dynamic(
  () => import("../../components/AnimatedPatternBackground"),
  { ssr: false },
);
const MobileBottomNav = dynamic(() => import('../../components/MobileBottomNav'), { ssr: false });
const Footer = dynamic(() => import('../../components/Footer'), { ssr: false });

export default function NodeSetupDocs() {
  const [activeTab, setActiveTab] = useState<"windows" | "linux">("windows");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-black text-white relative node-setup-page pb-24 md:pb-8">
      {mounted && <AnimatedPatternBackground />}

      {/* Container with max-width */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 relative z-10 text-center">
        {/* Back Link */}
        <Link
          href="/"
          className="inline-flex items-center text-yellow-400 hover:text-yellow-300 transition-colors mb-6 text-sm group"
        >
          <svg
            className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
            />
          </svg>
          Back to Home
        </Link>

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center shadow-md shadow-yellow-500/30">
              <svg
                className="w-5 h-5 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-yellow-400 via-orange-400 to-yellow-500 bg-clip-text text-transparent">
                Node Setup Guide
              </h1>
            </div>
          </div>
          <p className="text-gray-200 text-[15px] md:text-base">
            Complete documentation for running an Interchained node
          </p>
        </div>

        {/* Welcome Section */}
        <div className="bg-gradient-to-br from-gray-800/60 to-gray-900/60 rounded-xl border border-gray-700/40 backdrop-blur-sm p-5 md:p-6 mb-6">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-yellow-500/20 flex items-center justify-center flex-shrink-0">
              <svg
                className="w-5 h-5 text-yellow-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-white mb-2">
                Welcome to the Interchained Node Operators Protocol
              </h2>
              <p className="text-gray-200 text-[15px] md:text-base leading-relaxed">
                Welcome to INOP — your gateway to earning rewards, contributing
                to the network, and powering the future of decentralized
                infrastructure. Follow the instructions below to get your node
                online and connected to the Interchained network.
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-gradient-to-br from-gray-800/60 to-gray-900/60 rounded-xl border border-gray-700/40 backdrop-blur-sm overflow-hidden mb-6">
          <div className="flex border-b border-gray-700/40" role="tablist">
            <button
              role="tab"
              aria-selected={activeTab === "windows"}
              onClick={() => setActiveTab("windows")}
              className={`flex-1 px-4 py-3 font-semibold text-sm md:text-base transition-all ${
                activeTab === "windows"
                  ? "text-yellow-400 border-b-2 border-yellow-400 bg-yellow-400/5"
                  : "text-gray-300 hover:text-gray-100 hover:bg-gray-800/30"
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <svg
                  className="w-4 h-4"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M0 3.449L9.75 2.1v9.451H0m10.949-9.602L24 0v11.4H10.949M0 12.6h9.75v9.451L0 20.699M10.949 12.6H24V24l-12.9-1.801" />
                </svg>
                <span>Windows</span>
              </div>
            </button>
            <button
              role="tab"
              aria-selected={activeTab === "linux"}
              onClick={() => setActiveTab("linux")}
              className={`flex-1 px-4 py-3 font-semibold text-sm md:text-base transition-all ${
                activeTab === "linux"
                  ? "text-yellow-400 border-b-2 border-yellow-400 bg-yellow-400/5"
                  : "text-gray-300 hover:text-gray-100 hover:bg-gray-800/30"
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <span>Linux</span>
              </div>
            </button>
          </div>

          {/* Content constrained to readable width */}
          <div className="p-5 md:p-8">
            <div className="max-w-prose mx-auto">
              {activeTab === "windows" && (
                <div className="space-y-8">
                  {/* Step 1 */}
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <span className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-lg bg-yellow-400/20 text-yellow-400 text-sm md:text-base font-bold">
                        1
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl md:text-2xl font-bold text-white mb-3">
                        Download the Binary
                      </h3>
                      <p className="text-gray-200 text-[15px] md:text-base mb-4 leading-relaxed">
                        Download the latest Windows node executable from the
                        official GitHub releases:
                      </p>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <a
                          href="https://github.com/interchained/interchained/releases/download/genesis/interchained-genesis-win64.zip"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-yellow-400 to-orange-500 text-black hover:text-black font-semibold rounded-lg hover:shadow-lg hover:shadow-yellow-400/30 transition-all text-sm md:text-base no-underline"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                            />
                          </svg>
                          Download Windows Binary
                        </a>
                        <a
                          href="https://github.com/interchained/interchained/releases"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mining-btn px-4 py-2.5 text-sm md:text-base inline-flex items-center justify-center gap-2"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                          </svg>
                          ITC Source Code
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <span className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-lg bg-yellow-400/20 text-yellow-400 text-sm md:text-base font-bold">
                        2
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl md:text-2xl font-bold text-white mb-3">
                        Extract the Archive
                      </h3>
                      <p className="text-gray-200 text-[15px] md:text-base leading-relaxed">
                        Right-click the downloaded{" "}
                        <code className="px-2 py-0.5 bg-gray-700/50 rounded text-yellow-400 text-sm">
                          .zip
                        </code>{" "}
                        file and select <strong>"Extract All..."</strong> to
                        unzip the contents to a folder on your machine.
                      </p>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <span className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-lg bg-yellow-400/20 text-yellow-400 text-sm md:text-base font-bold">
                        3
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl md:text-2xl font-bold text-white mb-3">
                        Start the Daemon
                      </h3>
                      <p className="text-gray-200 text-[15px] md:text-base leading-relaxed">
                        Open the extracted folder and double-click{" "}
                        <code className="px-2 py-0.5 bg-gray-700/50 rounded text-yellow-400 text-sm">
                          interchainedd.exe
                        </code>{" "}
                        to start the daemon. A terminal window will appear and
                        begin syncing with the network.
                      </p>
                    </div>
                  </div>

                  {/* Step 4 */}
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <span className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-lg bg-yellow-400/20 text-yellow-400 text-sm md:text-base font-bold">
                        4
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl md:text-2xl font-bold text-white mb-3">
                        Connect to the Network
                      </h3>
                      <p className="text-gray-200 text-[15px] md:text-base mb-4 leading-relaxed">
                        To ensure your node connects to peers, add the official
                        seed node when starting the daemon:
                      </p>
                      <div className="bg-gray-900/80 rounded-lg p-3 md:p-4 border border-gray-800 overflow-x-auto">
                        <code className="text-green-400 font-mono text-xs sm:text-sm whitespace-pre">
                          interchainedd.exe -addnode=seed.interchained.org:17101
                        </code>
                      </div>
                    </div>
                  </div>

                  {/* Step 5 */}
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <span className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-lg bg-yellow-400/20 text-yellow-400 text-sm md:text-base font-bold">
                        5
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl md:text-2xl font-bold text-white mb-3">
                        Verify Synchronization
                      </h3>
                      <p className="text-gray-200 text-[15px] md:text-base leading-relaxed">
                        Monitor the console logs to watch blocks syncing and
                        peers connecting. Once you see continuous block
                        synchronization, your node is online and participating
                        in the network!
                      </p>
                    </div>
                  </div>

                  {/* Success Callout */}
                  <div className="p-4 md:p-5 bg-green-500/10 border border-green-500/30 rounded-lg">
                    <div className="flex items-start gap-3">
                      <svg
                        className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 relative z-10 text-center">
                        <h4 className="text-green-400 font-semibold mb-1 text-base">
                          Ready to Earn Rewards
                        </h4>
                        <p className="text-gray-200 text-sm leading-relaxed">
                          Your Windows node is now live! Use the built-in CLI
                          tools or monitor the console to track your node's
                          health and performance.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "linux" && (
                <div className="space-y-8">
                  {/* Info Callout */}
                  <div className="p-4 md:p-5 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                    <div className="flex items-start gap-3">
                      <svg
                        className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <div>
                        <h4 className="text-yellow-400 font-semibold mb-1 text-base">
                          Recommended Environment
                        </h4>
                        <p className="text-gray-200 text-sm leading-relaxed">
                          Ubuntu 22.04 LTS or similar Debian-based
                          distributions. Ensure you have root/sudo access for
                          installing dependencies.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Step 1 */}
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <span className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-lg bg-yellow-400/20 text-yellow-400 text-sm md:text-base font-bold">
                        1
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl md:text-2xl font-bold text-white mb-3">
                        Install System Dependencies
                      </h3>
                      <p className="text-gray-200 text-[15px] md:text-base mb-4 leading-relaxed">
                        First, update your package manager and install all
                        required build tools and libraries:
                      </p>
                      <div className="bg-gray-900/80 rounded-lg p-3 md:p-4 border border-gray-800 overflow-x-auto">
                        <pre className="text-green-400 font-mono text-xs sm:text-sm whitespace-pre">{`sudo apt update && sudo apt install -y software-properties-common
sudo add-apt-repository -y ppa:ubuntu-toolchain-r/test
sudo apt update
sudo apt install -y gcc-13 g++-13 \\
  build-essential automake libtool pkg-config git \\
  libevent-dev libzmq3-dev libssl-dev \\
  libboost-all-dev libdb5.3-dev libdb5.3++-dev \\
  libprotobuf-dev protobuf-compiler libqrencode-dev`}</pre>
                      </div>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <span className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-lg bg-yellow-400/20 text-yellow-400 text-sm md:text-base font-bold">
                        2
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl md:text-2xl font-bold text-white mb-3">
                        Set Environment Variables
                      </h3>
                      <p className="text-gray-200 text-[15px] md:text-base mb-4 leading-relaxed">
                        Export the required compiler and build flags to ensure
                        optimal compilation:
                      </p>
                      <div className="bg-gray-900/80 rounded-lg p-3 md:p-4 border border-gray-800 overflow-x-auto">
                        <pre className="text-green-400 font-mono text-xs sm:text-sm whitespace-pre">{`export CC=gcc-13 CXX=g++-13
export CXXFLAGS="-std=c++14 -O2 -pipe -fstack-protector-strong"
export CFLAGS="-O2 -pipe -fstack-protector-strong"
export LDFLAGS="-Wl,-O1 -Wl,--as-needed"`}</pre>
                      </div>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <span className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-lg bg-yellow-400/20 text-yellow-400 text-sm md:text-base font-bold">
                        3
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl md:text-2xl font-bold text-white mb-3">
                        Clone and Prepare Source
                      </h3>
                      <p className="text-gray-200 text-[15px] md:text-base mb-4 leading-relaxed">
                        Clone the Interchained repository and run the autogen
                        script to prepare the build system:
                      </p>
                      <div className="bg-gray-900/80 rounded-lg p-3 md:p-4 border border-gray-800 overflow-x-auto">
                        <pre className="text-green-400 font-mono text-xs sm:text-sm whitespace-pre">{`git clone https://github.com/interchained/interchained.git
cd interchained
./autogen.sh`}</pre>
                      </div>
                    </div>
                  </div>

                  {/* Step 4 */}
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <span className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-lg bg-yellow-400/20 text-yellow-400 text-sm md:text-base font-bold">
                        4
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl md:text-2xl font-bold text-white mb-3">
                        Configure Build Options
                      </h3>
                      <p className="text-gray-200 text-[15px] md:text-base mb-4 leading-relaxed">
                        Configure the build with wallet support enabled and GUI
                        disabled for headless server operation:
                      </p>
                      <div className="bg-gray-900/80 rounded-lg p-3 md:p-4 border border-gray-800 overflow-x-auto">
                        <pre className="text-green-400 font-mono text-xs sm:text-sm whitespace-pre">{`./configure \\
  --enable-wallet \\
  --without-gui \\
  --disable-bench \\
  --disable-tests \\
  --with-zmq \\
  --with-miniupnpc=no \\
  --with-incompatible-bdb`}</pre>
                      </div>
                    </div>
                  </div>

                  {/* Step 5 */}
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <span className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-lg bg-yellow-400/20 text-yellow-400 text-sm md:text-base font-bold">
                        5
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl md:text-2xl font-bold text-white mb-3">
                        Compile the Source
                      </h3>
                      <p className="text-gray-200 text-[15px] md:text-base mb-4 leading-relaxed">
                        Build the binaries using all available CPU cores for
                        faster compilation:
                      </p>
                      <div className="bg-gray-900/80 rounded-lg p-3 md:p-4 border border-gray-800 overflow-x-auto">
                        <pre className="text-green-400 font-mono text-xs sm:text-sm whitespace-pre">
                          make -j$(nproc)
                        </pre>
                      </div>
                      <p className="text-gray-200 text-sm mt-3 leading-relaxed">
                        <strong>Note:</strong> Compilation may take 15-30
                        minutes depending on your system. The{" "}
                        <code className="px-2 py-0.5 bg-gray-700/50 rounded text-yellow-400">
                          -j$(nproc)
                        </code>{" "}
                        flag uses all available CPU cores.
                      </p>
                    </div>
                  </div>

                  {/* Step 6 */}
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <span className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-lg bg-yellow-400/20 text-yellow-400 text-sm md:text-base font-bold">
                        6
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl md:text-2xl font-bold text-white mb-3">
                        Start the Node & Sync
                      </h3>
                      <p className="text-gray-200 text-[15px] md:text-base mb-4 leading-relaxed">
                        Launch the daemon with the official seed node to begin
                        synchronization:
                      </p>
                      <div className="bg-gray-900/80 rounded-lg p-3 md:p-4 border border-gray-800 overflow-x-auto mb-4">
                        <pre className="text-green-400 font-mono text-xs sm:text-sm whitespace-pre">
                          ./src/interchainedd
                          -addnode=seed.interchained.org:17101
                        </pre>
                      </div>
                      <p className="text-gray-200 text-[15px] md:text-base mb-3 leading-relaxed">
                        Alternatively, run as a background daemon:
                      </p>
                      <div className="bg-gray-900/80 rounded-lg p-3 md:p-4 border border-gray-800 overflow-x-auto">
                        <pre className="text-green-400 font-mono text-xs sm:text-sm whitespace-pre">
                          ./src/interchainedd -daemon
                          -addnode=seed.interchained.org:17101
                        </pre>
                      </div>
                    </div>
                  </div>

                  {/* Step 7 */}
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <span className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-lg bg-yellow-400/20 text-yellow-400 text-sm md:text-base font-bold">
                        7
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl md:text-2xl font-bold text-white mb-3">
                        Verify Synchronization
                      </h3>
                      <p className="text-gray-200 text-[15px] md:text-base mb-4 leading-relaxed">
                        Check your node's blockchain sync status using the CLI:
                      </p>
                      <div className="bg-gray-900/80 rounded-lg p-3 md:p-4 border border-gray-800 overflow-x-auto">
                        <pre className="text-green-400 font-mono text-xs sm:text-sm whitespace-pre">
                          ./src/interchained-cli getblockchaininfo
                        </pre>
                      </div>
                      <p className="text-gray-200 text-sm mt-3 leading-relaxed">
                        Monitor the{" "}
                        <code className="px-2 py-0.5 bg-gray-700/50 rounded text-yellow-400">
                          blocks
                        </code>{" "}
                        field to track synchronization progress. Your node is
                        fully synced when it matches the current network height.
                      </p>
                    </div>
                  </div>

                  {/* Success Callout */}
                  <div className="p-4 md:p-5 bg-green-500/10 border border-green-500/30 rounded-lg">
                    <div className="flex items-start gap-3">
                      <svg
                        className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <div>
                        <h4 className="text-green-400 font-semibold mb-1 text-base">
                          Node Successfully Deployed
                        </h4>
                        <p className="text-gray-200 text-sm leading-relaxed">
                          Your Linux node is now running! For detailed CLI
                          commands and advanced configuration, visit the{" "}
                          <a
                            href="https://interchained.com/6/interchained-node-quickstart-interchainedd-interchained"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-yellow-400 hover:text-yellow-300 underline"
                          >
                            official quickstart guide
                          </a>
                          .
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Best Practices */}
        <div className="bg-gradient-to-br from-gray-800/40 to-gray-900/40 rounded-xl border border-gray-700/40 backdrop-blur-sm p-5 md:p-6 mb-6">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-5 flex items-center gap-3">
            <svg
              className="w-6 h-6 max-w-6 max-h-6 flex-shrink-0 text-yellow-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
              />
            </svg>
            Best Practices & Tips
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-start gap-3 p-4 bg-gray-800/30 rounded-lg border border-gray-700/30">
              <div className="w-8 h-8 rounded-lg bg-yellow-400/20 flex items-center justify-center flex-shrink-0">
                <svg
                  className="w-4 h-4 text-yellow-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
              </div>
              <div>
                <h3 className="text-base md:text-lg font-semibold text-white mb-1">
                  One Node Per Domain/Port
                </h3>
                <p className="text-gray-200 text-sm leading-relaxed">
                  Each node you register must run on a unique domain or port
                  combination. Never try to register the same endpoint multiple
                  times.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 bg-gray-800/30 rounded-lg border border-gray-700/30">
              <div className="w-8 h-8 rounded-lg bg-blue-400/20 flex items-center justify-center flex-shrink-0">
                <svg
                  className="w-4 h-4 text-blue-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              </div>
              <div>
                <h3 className="text-base md:text-lg font-semibold text-white mb-1">
                  Maximize Uptime
                </h3>
                <p className="text-gray-200 text-sm leading-relaxed">
                  Use systemd (Linux), pm2, or screen sessions to keep your node
                  running 24/7. Consistent uptime boosts your reward points.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 bg-gray-800/30 rounded-lg border border-gray-700/30">
              <div className="w-8 h-8 rounded-lg bg-green-400/20 flex items-center justify-center flex-shrink-0">
                <svg
                  className="w-4 h-4 text-green-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
              </div>
              <div>
                <h3 className="text-base md:text-lg font-semibold text-white mb-1">
                  Monitor Health Daily
                </h3>
                <p className="text-gray-200 text-sm leading-relaxed">
                  Check your dashboard frequently to ensure your node shows as
                  "ONLINE" and earning points. Address connectivity issues
                  immediately.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 bg-gray-800/30 rounded-lg border border-gray-700/30">
              <div className="w-8 h-8 rounded-lg bg-purple-400/20 flex items-center justify-center flex-shrink-0">
                <svg
                  className="w-4 h-4 text-purple-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
              </div>
              <div>
                <h3 className="text-base md:text-lg font-semibold text-white mb-1">
                  Firewall Configuration
                </h3>
                <p className="text-gray-200 text-sm leading-relaxed">
                  Open port 17101 (or your custom port) in your firewall for
                  incoming P2P connections. This ensures optimal network
                  participation.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Additional Resources */}
        <div className="bg-gradient-to-br from-gray-800/40 to-gray-900/40 rounded-xl border border-gray-700/40 backdrop-blur-sm p-5 md:p-6 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-5 flex items-center text-center gap-3">
            <svg
              className="w-6 h-6 max-w-6 max-h-6 flex-shrink-0 text-yellow-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
              />
            </svg>
            Additional Resources
          </h2>

          {/* ITC Source Code Button - Prominent */}
          <div className="mb-6 text-center">
            <a
              href="https://github.com/interchained/interchained/releases"
              target="_blank"
              rel="noopener noreferrer"
              className="mining-btn px-8 sm:px-10 py-4 sm:py-5 text-base md:text-lg inline-flex items-center gap-2"
            >
              <svg
                className="w-5 h-5"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
              </svg>
              ITC Source Code
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

            <a
              href="https://interchained.com/6/interchained-node-quickstart-interchainedd-interchained"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 bg-gray-800/40 hover:bg-gray-800/60 border border-gray-700/40 hover:border-gray-600/40 rounded-lg transition-all group"
            >
              <svg
                className="w-5 h-5 text-yellow-400 group-hover:scale-110 transition-transform"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
              <div>
                <h4 className="text-white font-semibold text-sm">
                  CLI Quickstart
                </h4>
                <p className="text-gray-200 text-xs">Command reference</p>
              </div>
            </a>

            <a
              href="https://t.me/interchained"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 bg-gray-800/40 hover:bg-gray-800/60 border border-gray-700/40 hover:border-gray-600/40 rounded-lg transition-all group"
            >
              <svg
                className="w-5 h-5 text-yellow-400 group-hover:scale-110 transition-transform"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
              </svg>
              <div>
                <h4 className="text-white font-semibold text-sm">
                  Telegram Support
                </h4>
                <p className="text-gray-200 text-xs">Join community</p>
              </div>
            </a>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-700/40 text-center">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-yellow-400 to-orange-500 text-black hover:text-black font-semibold rounded-lg hover:shadow-lg hover:shadow-yellow-400/30 transition-all text-sm md:text-base no-underline"
            >
              <span>Go to Operator Dashboard</span>
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                />
              </svg>
            </Link>
          </div>
        </div>
      </div>

      {/* Scoped styles - limit icon sizes only on this page */}
      <style jsx>{`
        :global(.node-setup-page) svg:not(.recharts-surface),
        :global(.node-setup-page) img {
          max-width: 48px;
          max-height: 48px;
        }

        :global(.node-setup-page) .icon-lg {
          max-width: 64px !important;
          max-height: 64px !important;
        }

        :global(.node-setup-page) .icon-sm {
          max-width: 24px !important;
          max-height: 24px !important;
        }
      `}</style>
      
      <Footer />
      
      {/* Mobile spacer - creates scrollable space above mobile nav */}
      <div className="md:hidden" style={{ height: '130px', minHeight: '130px', visibility: 'hidden' }} aria-hidden="true">
        ⚡ Powered by Interchained
      </div>
      
      <MobileBottomNav />
    </div>
  );
}
