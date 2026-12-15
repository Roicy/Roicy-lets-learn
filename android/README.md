# 知栈 Android 版

安装包是独立运行的 Android 应用，包名 `com.roicy.learn`。题库、插画、讲解和练习页面均内置，无需电脑保持开机。安装要求 Android 8.0 及以上和较新的 Android System WebView。第一次安装时，只允许可信的文件管理器或浏览器打开已核对来源的 APK。

## 在 Windows 上构建

需要 Node.js 20 或更高版本、JDK 17、Android SDK Platform 36 和 Build Tools 36.0.0。在仓库根目录打开 PowerShell，若已设置 `JAVA_HOME` 和 `ANDROID_HOME` 则可省略对应参数。

```powershell
.\android\build.ps1 -Jdk 'C:\Dev\jdk-17' -Sdk "$env:LOCALAPPDATA\Android\Sdk"
Get-FileHash .\dist\Roicy-lets-learn-v1.3.0.apk -Algorithm SHA256
```

- 脚本先构建单文件网页，只打包指定的资源和代码，再对齐、签名和验签。生成的 APK 与同名 `.sha256` 校验文件位于 `dist\`。加 `-UnsignedOnly` 可只检查编译和对齐，未签名包不能直接安装。
- 发布新版本时同步更新 `package.json` 和 `AndroidManifest.xml` 中的版本，并递增 `versionCode`。要保留已安装应用的数据，请使用相同的包名和原签名证书覆盖安装。
- 首次签名会在当前用户的 `%LOCALAPPDATA%\RoicyLetsLearn\signing\` 生成 PKCS#12 签名文件和受 Windows DPAPI 保护的口令文件。后续构建会复用它们。请保留原 Windows 用户环境并妥善保管签名材料，复制 DPAPI 文件到另一台电脑通常无法解密。不要提交或分发这些文件。
- 构建不需要 DeepSeek API Key。仓库忽略本地 SDK、构建目录、安装包及签名文件。发布时只分发已验签的正式 APK 及校验文件。

## 手机数据

[KeyVault.java](src/com/roicy/learn/KeyVault.java) 使用 Android Keystore 和 AES-GCM，将每次输入并通过验证的 Key 加密后写入私有免备份目录。已启用「在此设备记住 Key」时，重开应用从本机读取，点「断开并删除」会清除密文和对应的加密密钥。学习记录和密钥分开存储，迁移时只导出学习记录。卸载或清除应用数据前请先导出。

[MainActivity.java](src/com/roicy/learn/MainActivity.java) 只在内置页面启用本机接口，用脚本哈希限制代码执行。联网验证、评估、讲解及备用转写直连 DeepSeek。参考链接交由系统浏览器打开。麦克风按需申请，拒绝权限仍可打字和自评。
