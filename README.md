# 烘豆 自签源

「烘豆」（E-Meter 烘豆机的 iOS 伴侣 app）的软件源。app 的源码在私有仓库里，这里只放**编译好的未签名安装包**、图标和软件源文件。

## 订阅地址

```
https://raw.githubusercontent.com/Somno-25/eroast-source/main/source.json
```

在签名 app 里「添加软件源」并粘贴上面的地址。安装包是未签名的 IPA，需要用 Apple ID 自签。

也可以直接在 [Releases](../../releases) 下载 IPA，用 Sideloadly 等工具自签安装。

## 安装包从哪里来

每次 app 仓库构建出新版本后，会自动把安装包发布到本仓库的 Releases，然后这里的 `update-source` 会重新生成 `source.json`。

自动同步需要先配置一次：

1. 在 GitHub 里创建一个 fine-grained personal access token，**只对本仓库**授予 Contents 读写权限。
2. 在 app 仓库的 Settings → Secrets and variables → Actions 里添加这个 token，名字为 `FEED_TOKEN`。

没有配置 `FEED_TOKEN` 时，app 仓库照常构建，只是不同步到这里；这时可以手动发布：

```sh
gh release create v0.2.1.10 ERoast-v0.2.1.10-unsigned.ipa --title "烘豆 0.2.1 (build 10)" --notes "……"
```

## 文件

- `app.json`：app 的名称、包名和介绍
- `scripts/build-source.mjs`：读取本仓库的 Releases，生成 `source.json` 和 `index.html`
- `.github/workflows/update.yml`：有新 Release、配置变化或手动触发时重新生成
- `icon.png`：app 图标
