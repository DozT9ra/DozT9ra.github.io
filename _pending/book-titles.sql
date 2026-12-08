-- 9raSmart book rename (Ayoub, 2026-12-08): 'كتاب 9raSmart · <subject> · الأولى إعدادي · نسخة التلميذ · الموسم الدراسي 2026-2027'
-- Run ONLY on the publish word. Verify titles after: select name,title from pay.pages where name like 'livre-%-eleve.pdf';

update pay.pages set title='كتاب 9raSmart · الرياضيات · الأولى إعدادي · نسخة التلميذ · الموسم الدراسي 2026-2027' where name='livre-math-1ac-eleve.pdf';
update pay.pages set title='كتاب 9raSmart · الفيزياء والكيمياء · الأولى إعدادي · نسخة التلميذ · الموسم الدراسي 2026-2027' where name='livre-pc-1ac-eleve.pdf';
update pay.pages set title='كتاب 9raSmart · علوم الحياة والأرض · الأولى إعدادي · نسخة التلميذ · الموسم الدراسي 2026-2027' where name='livre-svt-1ac-eleve.pdf';
update pay.pages set title='كتاب 9raSmart · اللغة العربية · الأولى إعدادي · نسخة التلميذ · الموسم الدراسي 2026-2027' where name='livre-ar-1ac-eleve.pdf';
update pay.pages set title='كتاب 9raSmart · اللغة الفرنسية · الأولى إعدادي · نسخة التلميذ · الموسم الدراسي 2026-2027' where name='livre-fr-1ac-eleve.pdf';
update pay.pages set title='كتاب 9raSmart · اللغة الإنجليزية · الأولى إعدادي · نسخة التلميذ · الموسم الدراسي 2026-2027' where name='livre-en-1ac-eleve.pdf';
update pay.pages set title='كتاب 9raSmart · التربية الإسلامية · الأولى إعدادي · نسخة التلميذ · الموسم الدراسي 2026-2027' where name='livre-isl-1ac-eleve.pdf';
update pay.pages set title='كتاب 9raSmart · الاجتماعيات · الأولى إعدادي · نسخة التلميذ · الموسم الدراسي 2026-2027' where name='livre-hist-1ac-eleve.pdf';
update pay.pages set title='كتاب 9raSmart · المعلوميات · الأولى إعدادي · نسخة التلميذ · الموسم الدراسي 2026-2027' where name='livre-ict-1ac-eleve.pdf';

-- Teacher manual row label lives in the teacher-space HTML (jod-index candidate), not in pay.pages:
-- كتاب 9raSmart · اللغة العربية · الأولى إعدادي · نسخة الأستاذ · الموسم الدراسي 2026-2027
