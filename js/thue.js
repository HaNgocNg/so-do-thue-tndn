// thue.js: khai báo các sắc thuế và sơ đồ của web.
// Muốn thêm một sắc thuế (ví dụ thuế TNCN): thêm file data/<tên>.json, rồi thêm một mục ở đây.

// Mỗi sắc thuế có những màn hình riêng nào (nhãn trên thanh menu)
export const THUE = {
  cit: { ten: 'CIT', day_du: 'Corporate income tax', man: ['xuoi', 'nguoc', 'dieu-chinh', 'to-tinh', 'ra-soat'] },
  vat: { ten: 'VAT', day_du: 'Value added tax', man: ['vat'] },
}

// Mỗi sơ đồ: thuộc sắc thuế nào, nhãn gì, và công thức hiện phía trên.
// kieu 'xep': các dòng xếp chồng, dòng dưới giải thích một ô của dòng trên.
// kieu 'dai': một dải nằm ngang.
// Trong công thức: chuỗi = dấu hoặc chữ; mảng = ô bấm được [nhãn, id nhánh, là kết quả?]
export const SO_DO = {
  xuoi: {
    thue: 'cit', nhan: 'Top-down', kieu: 'xep', goc: 'CIT return item',
    cong_thuc: [
      [['CIT before incentives', 'f-ts', 1], '=', '(', ['Assessable income', 'f-tntt'], '−', ['S&T Fund', 'f-quy'], ')', '×', ['Tax rate', 'f-ts']],
      [['Assessable income', 'f-tntt', 1], '=', ['Taxable income', 'f-tnct'], '−', '(', ['Tax-exempt income', 'f-mt'], '+', ['Losses carried forward', 'f-lo'], ')'],
      [['Taxable income', 'f-tnct', 1], '=', ['Revenue', 'f-dt'], '−', ['Deductible expenses', 'f-cp'], '+', ['Other income', 'f-tnk']],
      [['CIT payable', 'f-root', 1], '=', ['CIT before incentives', 'f-ts'], '−', ['Incentives', 'f-ud'], '−', ['30% reduction', 'f-g30'], '−', ['Foreign tax credit', 'f-nn']],
      [['CIT still payable', 'f-nop', 1], '=', ['CIT payable', 'f-root'], '−', ['Provisional CIT paid', 'f-nop-1']],
    ],
  },
  nguoc: {
    thue: 'cit', nhan: 'From profit', kieu: 'dai', goc: 'CIT return item',
    cong_thuc: [[['A1 Accounting profit', 'r-a1'], '+', ['B1 Increases', 'r-b1'], '−', ['B8 Decreases', 'r-b8'], '=', ['B13 Taxable income', 'r-b13', 1],
      '−', ['C2 Exempt income', 'r-c2'], '−', ['C3 Losses', 'r-c3'], '=', ['C4 Assessable income', 'r-c4', 1], '−', ['C5 S&T Fund', 'r-c5'], '×', ['Tax rate', 'r-c9'],
      '−', ['C10 Incentives', 'r-c10'], '−', ['C15 30% reduction', 'r-c15'], '−', ['C16 Foreign tax', 'r-c16'], '=', ['C17 CIT payable', 'r-c17', 1], '−', ['G Provisional CIT', 'r-g'], '=', ['I Balance', 'r-i', 1]]],
  },
  vat: {
    thue: 'vat', nhan: 'VAT map', kieu: 'xep', goc: 'VAT return item',
    cong_thuc: [
      [['VAT payable', 'v-root', 1], '=', ['Output VAT', 'v-ra'], '−', ['Creditable input VAT', 'v-vao'], '−', ['Credit brought forward and adjustments', 'v-truoc'], '−', ['Project VAT offset', 'v-da']],
      [['Output VAT', 'v-ra', 1], '=', ['Taxable price', 'v-gia'], '×', ['VAT rate', 'v-tx'], 'at the', ['tax point', 'v-td']],
      [['Creditable input VAT', 'v-vao', 1], '=', 'VAT on purchases that', ['serve taxable sales', 'v-vao-1'], '+', ['have valid documents and payment', 'v-dk']],
      [['If negative', 'v-kq', 1], '→', ['carry forward', 'v-kq-43'], 'or', ['claim a refund', 'v-hoan']],
    ],
  },
}
