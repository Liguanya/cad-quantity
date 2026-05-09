# CAD图纸算量系统

基于 GB/T 50856-2024《建设工程工程量清单计价标准》的CAD图纸自动算量工具。

## 功能特点

- 📤 **拖拽上传**：支持DWG格式图纸文件上传
- 🔍 **智能识别**：自动识别墙体、门窗、标注等图层
- 📐 **标准计算**：按照2024版清单计价标准计算工程量
- 📊 **Excel导出**：生成符合规范的工程量清单Excel文件

## 支持的图层类型

| 图层名称 | 识别内容 | 工程量类型 |
|---------|---------|-----------|
| WALL / 墙体 | 墙体线 | 长度(m) |
| DOOR / 门 | 门图块 | 数量(樘) |
| WINDOW / 窗 | 窗图块 | 数量(樘) |
| DIM / 标注 | 尺寸标注 | - |
| AREA / 面积 | 面积标注 | 面积(m²) |

## 技术栈

- **前端**：HTML5 + CSS3 + JavaScript
- **后端**：Python Flask
- **CAD处理**：ezdxf
- **Excel导出**：openpyxl

## 工程量计算标准

本系统按照 GB/T 50856-2024《建设工程工程量清单计价标准》进行计算：

### 墙体工程量
- 砌体墙：按设计图示尺寸以体积计算
- 墙板：按设计图示尺寸以面积计算

### 门窗工程量
- 门：按设计图示数量（樘）计算
- 窗：按设计图示数量（樘）计算

### 楼地面工程量
- 按设计图示尺寸以面积计算

## 部署指南

### 方式一：Railway部署

1. 注册 [Railway](https://railway.app/) 账号
2. 连接GitHub仓库
3. 添加环境变量：`PORT=5000`
4. 部署

### 方式二：Render部署

1. 注册 [Render](https://render.com/) 账号
2. 创建新的Web Service
3. 连接GitHub仓库
4. 设置：
   - Build Command: `cd python && pip install -r requirements.txt`
   - Start Command: `cd python && gunicorn app:app -b 0.0.0.0:$PORT`

### 方式三：本地运行

```bash
# 克隆仓库
git clone https://github.com/Liguanya/cad-quantity.git
cd cad-quantity/python

# 安装依赖
pip install -r requirements.txt

# 运行服务
python app.py

# 访问 http://localhost:5000
```

## API接口

### POST /api/upload
上传并处理DWG文件

```bash
curl -X POST -F "file=@example.dwg" http://localhost:5000/api/upload
```

响应示例：
```json
{
  "success": true,
  "summary": {
    "walls": 156.5,
    "doors": 8,
    "windows": 12,
    "totalArea": 245.8
  },
  "layers": [...],
  "quantity": [...],
  "download_url": "/api/download/xxx"
}
```

### GET /api/download/{file_id}
下载工程量Excel文件

### GET /api/health
健康检查接口

### GET /api/standard
获取清单计价标准信息

## 项目结构

```
cad-quantity/
├── index.html          # 主页面
├── css/
│   └── style.css       # 样式文件
├── js/
│   └── app.js          # 前端逻辑
├── python/
│   ├── app.py          # Flask后端
│   ├── requirements.txt # Python依赖
│   ├── dwg_processor.py    # DWG处理模块
│   ├── quantity_calculator.py  # 工程量计算
│   └── excel_exporter.py   # Excel导出
└── .github/
    └── workflows/
        └── deploy.yml  # 部署配置
```

## 注意事项

1. **DWG版本**：支持 AutoCAD 2000-2024 版本的DWG文件
2. **图层命名**：建议使用规范的图层名称以便自动识别
3. **文件大小**：最大支持50MB的DWG文件
4. **计算精度**：工程量保留2位小数

## 免责声明

本工具生成的工程量仅供参考，最终工程量应以设计图纸和现场实际情况为准。

## License

MIT License

---

Made with ❤️ for construction industry
