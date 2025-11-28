module.exports = {
  packagerConfig: {
    icon: "./build/icon", // Path to the icon (without extension)
  },
  rebuildConfig: {},
  makers: [
    {
      name: "@electron-forge/maker-squirrel",
      config: {
        name: "IDE",
        authors: "KanCorp",
        exe: "IDE.exe",
        setupExe: "IDE-Setup.exe",
        noMsi: false, // Creates both .exe and .msi
        setupIcon: "./build/icon.ico", // Path to the Windows icon
      },
    },
    {
      name: "@electron-forge/maker-zip",
      platforms: ["darwin", "win32"],
    },
    {
      name: "@electron-forge/maker-deb",
      config: {},
    },
    {
      name: "@electron-forge/maker-rpm",
      config: {},
    },
  ],
};
