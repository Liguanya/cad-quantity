"""
CAD图纸算量系统 - Flask后端
基于 GB/T 50856-2024《建设工程工程量清单计价标准》
"""

import os
import uuid
import tempfile
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS

from dwg_processor import DWGProcessor
from quantity_calculator import QuantityCalculator
from excel_exporter import ExcelExporter

app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = tempfile.mkdtemp(prefix='cad_quantity_')
ALLOWED_EXTENSIONS = {'dwg'}
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = MAX_FILE_SIZE


def allowed_file(filename):
    """检查文件扩展名是否允许"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


@app.route('/api/health', methods=['GET'])
def health_check():
    """健康检查接口"""
    return jsonify({
        'status': 'healthy',
        'service': 'CAD Quantity Calculator',
        'version': '1.0.0',
        'standard': 'GB/T 50856-2024'
    })


@app.route('/api/upload', methods=['POST'])
def upload_file():
    """
    上传并处理DWG文件
    
    请求:
        POST /api/upload
        Content-Type: multipart/form-data
        file: DWG文件
    
    返回:
        JSON: {
            "success": bool,
            "summary": {...},
            "layers": [...],
            "quantity": [...],
            "download_url": str
        }
    """
    # 检查是否有文件
    if 'file' not in request.files:
        return jsonify({
            'success': False,
            'error': '没有文件被上传'
        }), 400
    
    file = request.files['file']
    
    # 检查文件名
    if file.filename == '':
        return jsonify({
            'success': False,
            'error': '没有选择文件'
        }), 400
    
    # 检查文件类型
    if not allowed_file(file.filename):
        return jsonify({
            'success': False,
            'error': '不支持的文件格式，请上传DWG文件'
        }), 400
    
    # 保存上传的文件
    file_id = str(uuid.uuid4())
    original_filename = file.filename
    file_ext = os.path.splitext(original_filename)[1]
    saved_filename = f"{file_id}{file_ext}"
    file_path = os.path.join(app.config['UPLOAD_FOLDER'], saved_filename)
    
    try:
        file.save(file_path)
        
        # 处理DWG文件
        processor = DWGProcessor()
        layers_data = processor.process(file_path)
        
        # 计算工程量
        calculator = QuantityCalculator()
        quantity_data = calculator.calculate(layers_data)
        
        # 生成汇总
        summary = calculator.get_summary(layers_data, quantity_data)
        
        # 导出Excel
        exporter = ExcelExporter()
        excel_filename = f"工程量表_{file_id}.xlsx"
        excel_path = os.path.join(app.config['UPLOAD_FOLDER'], excel_filename)
        exporter.export(layers_data, quantity_data, excel_path)
        
        return jsonify({
            'success': True,
            'file_id': file_id,
            'filename': original_filename,
            'summary': summary,
            'layers': layers_data,
            'quantity': quantity_data,
            'download_url': f'/api/download/{file_id}'
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'处理文件时出错: {str(e)}'
        }), 500
        
    finally:
        # 清理上传的文件
        if os.path.exists(file_path):
            os.remove(file_path)


@app.route('/api/download/<file_id>', methods=['GET'])
def download_file(file_id):
    """
    下载工程量Excel文件
    
    参数:
        file_id: 文件ID
    
    返回:
        Excel文件
    """
    excel_filename = f"工程量表_{file_id}.xlsx"
    excel_path = os.path.join(app.config['UPLOAD_FOLDER'], excel_filename)
    
    if not os.path.exists(excel_path):
        return jsonify({
            'success': False,
            'error': '文件不存在或已过期'
        }), 404
    
    return send_file(
        excel_path,
        mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        as_attachment=True,
        download_name=excel_filename
    )


@app.route('/api/layers', methods=['GET'])
def get_layer_info():
    """
    获取支持的图层类型说明
    
    返回:
        JSON: 图层类型信息
    """
    layer_info = {
        'WALL': {
            'name': '墙体',
            'description': '建筑物墙体线',
            'unit': 'm',
            'calculation': 'length'
        },
        'DOOR': {
            'name': '门',
            'description': '门图块/门窗洞口',
            'unit': '樘',
            'calculation': 'count'
        },
        'WINDOW': {
            'name': '窗',
            'description': '窗图块/窗洞口',
            'unit': '樘',
            'calculation': 'count'
        },
        'DIM': {
            'name': '标注',
            'description': '尺寸标注线',
            'unit': '个',
            'calculation': 'count'
        },
        'AREA': {
            'name': '面积',
            'description': '面积标注区域',
            'unit': 'm²',
            'calculation': 'area'
        }
    }
    
    return jsonify({
        'success': True,
        'layers': layer_info
    })


@app.route('/api/standard', methods=['GET'])
def get_standard_info():
    """
    获取清单计价标准信息
    
    返回:
        JSON: 标准信息
    """
    standard_info = {
        'code': 'GB/T 50856-2024',
        'name': '建设工程工程量清单计价标准',
        'version': '2024年11月发布',
        'effective_date': '2024-11-01',
        'description': '本标准规定了建设工程工程量清单的编制方法、计价规则等内容'
    }
    
    return jsonify({
        'success': True,
        'standard': standard_info
    })


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    debug = os.environ.get('FLASK_DEBUG', 'false').lower() == 'true'
    app.run(host='0.0.0.0', port=port, debug=debug)
