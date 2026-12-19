YDC (id tdc) rebuilt in b150 from these sheets (A attack, B move, C reaction) and portrait.
Built: build_fighter.py --id tdc --a sheet_A.png --b sheet_B.png --c sheet_C.png (no --sheet-scale; auto size check OK).
head_check.py suggested C=0.94 from only 2 victory frames (head turned); a template match of the guard-pose hit frame against idle gave 1.02 at C=1.0, so C stays 1.0.
