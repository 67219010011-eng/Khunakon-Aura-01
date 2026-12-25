import React from 'react';
import { BookOpen, CheckCircle2, Database, KeyRound, Shield } from 'lucide-react';
import { CLEANLINESS_CATEGORIES, COLLEGE_NAME_TH } from '../constants/standards';
import { FIREBASE_PROJECT_INFO } from '../lib/firebase';

export function UserGuideView() {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          คู่มือการติดตั้งและใช้งานระบบ
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          สำหรับผู้ดูแลระบบ ผู้ประเมิน คณะกรรมการ และผู้ประกอบการร้านค้า {COLLEGE_NAME_TH}
        </p>
      </div>

      {/* Section 1: Firebase Installation & Auth Config */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-slate-900 dark:text-slate-100 font-semibold">
          <Database className="w-5 h-5 text-emerald-600" />
          <h2>1. การตั้งค่าฐานข้อมูล Firebase และระบบยืนยันตัวตน</h2>
        </div>

        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-3 leading-relaxed">
          <p>
            ระบบเชื่อมต่อกับ Cloud Firestore และ Firebase Authentication โดยดึงค่าคอนฟิกจากไฟล์{' '}
            <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
              firebase-applet-config.json
            </code>{' '}
            (Project ID ปัจจุบัน:{' '}
            <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
              {FIREBASE_PROJECT_INFO.projectId}
            </code>
            )
          </p>

          <ol className="list-decimal pl-5 space-y-2">
            <li>
              <strong>เปิดใช้งาน Email/Password Sign-in Provider:</strong> เข้าไปที่{' '}
              <span className="font-medium text-slate-900 dark:text-white">
                Firebase Console → Authentication → Sign-in method
              </span>{' '}
              กด Add new provider เลือก <strong>Email/Password</strong> แล้วเปิดใช้งาน Enable (รวมถึง Google Sign-in)
            </li>
            <li>
              <strong>เปลี่ยน Project ไปยังโปรเจกต์ Khunakon Aura-01 (กรณีใช้โปรเจกต์แยก):</strong>{' '}
              สามารถนำค่า Web App Config (apiKey, authDomain, projectId, appId, firestoreDatabaseId)
              จาก Firebase Console มาแทนที่ในไฟล์{' '}
              <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                firebase-applet-config.json
              </code>{' '}
              และ Deploy ไฟล์{' '}
              <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                firestore.rules
              </code>
            </li>
            <li>
              <strong>เริ่มต้นข้อมูลร้านค้าและเกณฑ์ 5 หมวด:</strong> เมื่อเข้าสู่ระบบด้วยสิทธิ์{' '}
              <strong>Admin</strong> ไปที่เมนู <strong>จัดการระบบ</strong> แล้วกดปุ่ม{' '}
              <em>&ldquo;เติมข้อมูลร้านค้าและเกณฑ์มาตรฐานเริ่มต้น&rdquo;</em> เพื่อสร้างร้านค้า 6 ร้านและเกณฑ์ตรวจ 20 ข้ออัตโนมัติ
            </li>
          </ol>
        </div>
      </div>

      {/* Section 2: 4 User Roles */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-slate-900 dark:text-slate-100 font-semibold">
          <Shield className="w-5 h-5 text-emerald-600" />
          <h2>2. สิทธิ์ผู้ใช้งาน 4 ประเภท (Role-Based Access Control)</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Admin (ผู้ดูแลระบบ)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              อนุมัติและเปลี่ยนสิทธิ์สมาชิกทั้ง 4 ประเภท ผูกบัญชีร้านค้า จัดการข้อมูลร้านค้าและเกณฑ์ 5 หมวดหมู่ บันทึกประเมินและส่งออกรายงานทั้งหมด
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Evaluator (ผู้ประเมินมาตรฐาน)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              ตรวจให้คะแนนความสะอาด 5 หมวดหมู่ บันทึกข้อสังเกต สร้างรายการติดตามการปรับปรุง และตรวจรับรองผลการแก้ไขของร้านค้า
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Vendor (ผู้ประกอบการร้านค้า)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              ดูผลคะแนนประเมินย้อนหลังของร้านตนเอง อ่านความคิดเห็นและคำแนะนำ พร้อมส่งรายงานผลการปรับปรุงแก้ไขความสะอาด
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Committee (คณะกรรมการตรวจสอบ)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              ตรวจสอบ Dashboard ภาพรวม พิจารณารับรองผลการประเมิน แสดงความเห็นเพิ่มเติม ตรวจรับรองงานปรับปรุง และส่งออกรายงาน Excel/PDF
            </p>
          </div>
        </div>
      </div>

      {/* Section 3: 5 Categories */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-slate-900 dark:text-slate-100 font-semibold">
          <BookOpen className="w-5 h-5 text-emerald-600" />
          <h2>3. เกณฑ์มาตรฐานความสะอาด 5 หมวดหมู่ (คะแนนผ่าน ≥ 80%)</h2>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
          {CLEANLINESS_CATEGORIES.map((c) => (
            <div key={c.key} className="py-3 space-y-0.5">
              <div className="font-medium text-slate-900 dark:text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{c.title}</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 pl-6">
                {c.subtitle}
              </p>
            </div>
          ))}
        </div>

        <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
          <KeyRound className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>
            ระดับมาตรฐาน: <strong>ดีมาก (90–100%)</strong> · <strong>ดี (80–89.9%)</strong> ·{' '}
            <strong>พอใช้ (70–79.9%)</strong> · <strong>ต้องปรับปรุง (&lt;70%)</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
