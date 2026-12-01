function sanitizeCell_(val) {
  if (val === null || val === undefined) return '';
  var s = String(val).replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (/^[=+\-@\t\r]/.test(s)) {
    return "'" + s;
  }
  return s;
}

function isAuthorizedToken_(providedToken) {
  var expected = PropertiesService.getScriptProperties().getProperty('API_TOKEN');
  // If API_TOKEN is not configured in Script Properties yet, allow for backward compatibility
  if (!expected) return true;
  return providedToken === expected;
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.openById("168lddYtJ4qJ055OSM1kqiR50QbDv6jK4jaIbOKgxGOs");
    var sheet = ss.getSheets()[0];
    
    // สร้างหัวตารางกรณีเปิดใช้งานครั้งแรก (13 คอลัมน์)
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "ID การประเมิน",
        "ชื่อ",
        "นามสกุล",
        "วันที่ประเมิน",
        "บ้านเลขที่",
        "หมู่ที่",
        "ตำบล",
        "เบอร์โทรศัพท์",
        "คะแนนที่ได้",
        "อาการคัดกรองที่พบ",
        "ระดับความรุนแรง (สี)",
        "ข้อแนะนำ",
        "เวลาที่บันทึกข้อมูลในระบบ"
      ]);
      sheet.getRange("A1:M1").setFontWeight("bold").setBackground("#e0f2fe");
    }
    
    var action = data.action || 'add';
    
    if (action === 'delete') {
      if (!isAuthorizedToken_(data.apiToken)) {
        throw new Error("Unauthorized");
      }
      var targetId = data.id;
      var rows = sheet.getDataRange().getValues();
      var rowIndexToDelete = -1;
      
      // หา Row ที่มี ID ตรงกัน (ข้ามแถวแรกที่เป็น Header)
      for (var i = 1; i < rows.length; i++) {
        if (rows[i][0] === targetId) {
          rowIndexToDelete = i + 1; // getValues เป็น 0-indexed แต่ getRange/deleteRow เป็น 1-indexed
          break;
        }
      }
      
      if (rowIndexToDelete !== -1) {
        sheet.deleteRow(rowIndexToDelete);
        return ContentService.createTextOutput(JSON.stringify({
          status: "success",
          message: "ลบข้อมูลสำเร็จ"
        })).setMimeType(ContentService.MimeType.JSON);
      } else {
        throw new Error("ไม่พบข้อมูลที่ต้องการลบ");
      }
      
    } else if (action === 'update') {
      if (!isAuthorizedToken_(data.apiToken)) {
        throw new Error("Unauthorized");
      }
      var targetId = data.id;
      var rows = sheet.getDataRange().getValues();
      var rowIndexToUpdate = -1;
      
      for (var i = 1; i < rows.length; i++) {
        if (rows[i][0] === targetId) {
          rowIndexToUpdate = i + 1;
          break;
        }
      }
      
      if (rowIndexToUpdate !== -1) {
        // อัปเดตข้อมูลในแถวที่เจอ (คอลัมน์ B ถึง M)
        var updateRange = sheet.getRange(rowIndexToUpdate, 2, 1, 12);
        updateRange.setValues([[
          sanitizeCell_(data.firstName),
          sanitizeCell_(data.lastName),
          sanitizeCell_(data.assessDate),
          sanitizeCell_(data.addressNo),
          sanitizeCell_(data.addressMoo),
          sanitizeCell_(data.subDistrict),
          sanitizeCell_(data.phoneNumber),
          Number(data.score) || 0,
          sanitizeCell_(data.selectedItems),
          sanitizeCell_(data.levelLabel),
          sanitizeCell_(data.recommendation),
          sanitizeCell_(data.createdAt)
        ]]);
        return ContentService.createTextOutput(JSON.stringify({
          status: "success",
          message: "อัปเดตข้อมูลสำเร็จ"
        })).setMimeType(ContentService.MimeType.JSON);
      } else {
        throw new Error("ไม่พบข้อมูลที่ต้องการอัปเดต");
      }
      
    } else {
      // action === 'add' (ค่าเริ่มต้น)
      sheet.appendRow([
        sanitizeCell_(data.id),
        sanitizeCell_(data.firstName),
        sanitizeCell_(data.lastName),
        sanitizeCell_(data.assessDate),
        sanitizeCell_(data.addressNo),
        sanitizeCell_(data.addressMoo),
        sanitizeCell_(data.subDistrict),
        sanitizeCell_(data.phoneNumber),
        Number(data.score) || 0,
        sanitizeCell_(data.selectedItems),
        sanitizeCell_(data.levelLabel),
        sanitizeCell_(data.recommendation),
        sanitizeCell_(data.createdAt)
      ]);
      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        message: "บันทึกข้อมูลสำเร็จ"
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  try {
    // ถ้ามีการส่งพารามิเตอร์ตรวจสอบการเชื่อมต่อ
    if (e && e.parameter && e.parameter.check === 'test') {
      return ContentService.createTextOutput("OK").setMimeType(ContentService.MimeType.TEXT);
    }

    var token = (e && e.parameter && e.parameter.token) ? e.parameter.token : '';
    if (!isAuthorizedToken_(token)) {
      return ContentService.createTextOutput(JSON.stringify({
        status: "error",
        message: "Unauthorized"
      })).setMimeType(ContentService.MimeType.JSON);
    }

    var ss = SpreadsheetApp.openById("168lddYtJ4qJ055OSM1kqiR50QbDv6jK4jaIbOKgxGOs");
    var sheet = ss.getSheets()[0];
    
    if (sheet.getLastRow() <= 1) {
      return ContentService.createTextOutput(JSON.stringify({
        status: "success",
        data: []
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    // ดึงข้อมูลทั้งหมด
    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var rows = data.slice(1);
    
    var result = rows.map(function(row) {
      return {
        id: row[0],
        firstName: row[1],
        lastName: row[2],
        assessDate: row[3],
        addressNo: row[4],
        addressMoo: row[5],
        subDistrict: row[6],
        phoneNumber: row[7],
        score: row[8],
        selectedItems: row[9],
        levelLabel: row[10],
        recommendation: row[11],
        createdAt: row[12]
      };
    });
    
    // ถ้ามีการส่งพารามิเตอร์ตรวจสอบรหัสผ่าน
    if (e.parameter.check === 'test') {
       return ContentService.createTextOutput("OK").setMimeType(ContentService.MimeType.TEXT);
    }
    
    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      data: result
    })).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}
