const { sql, poolPromise } = require('../db');
const path = require('path');

const formatDate = (date) => {
  if (!date) return null;
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
};

const submitCandidate = async (req, res) => {
  try {
    const pool = await poolPromise;
    const {
      FirstName, MiddleName, LastName, DateOfBirth, Gender, DomicileState,
      Mobile, Email, Qualification, Discipline, YearOfPassing, CurrentEmployer,
      CurrentState, ExperienceYears, ExperienceMonths, WorkedWithReliance,
      RelationshipWithEmployee
    } = req.body;

    const ResumePath = req.file ? req.file.path : null;

    await pool.request()
      .input('FirstName', sql.NVarChar, FirstName)
      .input('MiddleName', sql.NVarChar, MiddleName)
      .input('LastName', sql.NVarChar, LastName)
      .input('DateOfBirth', sql.Date, DateOfBirth)
      .input('Gender', sql.NVarChar, Gender)
      .input('DomicileState', sql.NVarChar, DomicileState)
      .input('Mobile', sql.NVarChar, Mobile)
      .input('Email', sql.NVarChar, Email)
      .input('Qualification', sql.NVarChar, Qualification)
      .input('Discipline', sql.NVarChar, Discipline)
      .input('YearOfPassing', sql.Int, YearOfPassing)
      .input('CurrentEmployer', sql.NVarChar, CurrentEmployer)
      .input('CurrentState', sql.NVarChar, CurrentState)
      .input('ExperienceYears', sql.Int, ExperienceYears)
      .input('ExperienceMonths', sql.Int, ExperienceMonths)
      .input('WorkedWithReliance', sql.Bit, WorkedWithReliance)
      .input('RelationshipWithEmployee', sql.NVarChar, RelationshipWithEmployee)
      .input('ResumePath', sql.NVarChar, ResumePath)
      .execute('AddCandidate');

    res.status(200).json({ message: 'Candidate submitted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Submission failed' });
  }
};

const getAllCandidates = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM Candidates');
    const formatted = result.recordset.map(candidate => ({
      ...candidate,
      SubmissionDate: formatDate(candidate.SubmissionDate),
      ResumeDownloadURL: candidate.ResumePath 
        ? `http://localhost:3000/${candidate.ResumePath.replace(/\\/g, '/')}` 
        : null
    }));

    res.status(200).json(formatted);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch candidates' });
  }
};

const getCandidateById = async (req, res) => {
  try {
    const pool = await poolPromise;
    const { id } = req.params;

    const result = await pool.request()
      .input('Id', sql.Int, id)
      .query('SELECT * FROM Candidates WHERE Id = @Id');

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Candidate not found' });
    }

    const candidate = result.recordset[0];
    candidate.SubmissionDate = formatDate(candidate.SubmissionDate);
    candidate.DateOfBirth = formatDate(candidate.DateOfBirth);

    res.status(200).json(candidate);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch candidate' });
  }
};

const deleteCandidate = async (req, res) => {
  try {
    const pool = await poolPromise;
    const { id } = req.params;

    await pool.request()
      .input('Id', sql.Int, id)
      .query('DELETE FROM Candidates WHERE Id = @Id');

    res.status(200).json({ message: 'Candidate deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Deletion failed' });
  }
};

const filterCandidates = async (req, res) => {
  try {
    const pool = await poolPromise;
    const {
      Qualification, Discipline, DomicileState,
      ExperienceMin, ExperienceMax,
      YearOfPassingMin, YearOfPassingMax,
      UploadFromDate, UploadToDate,
      WorkedWithReliance, RelationshipWithEmployee,
      sortBy, sortOrder
    } = req.body;

    let query = 'SELECT * FROM Candidates WHERE 1=1';

    if (Qualification) query += ' AND Qualification = @Qualification';
    if (Discipline) query += ' AND Discipline = @Discipline';
    if (DomicileState) query += ' AND DomicileState = @DomicileState';
    if (ExperienceMin) query += ' AND ExperienceYears >= @ExperienceMin';
    if (ExperienceMax) query += ' AND ExperienceYears <= @ExperienceMax';
    if (YearOfPassingMin) query += ' AND YearOfPassing >= @YearOfPassingMin';
    if (YearOfPassingMax) query += ' AND YearOfPassing <= @YearOfPassingMax';
    if (UploadFromDate) query += ' AND SubmissionDate >= @UploadFromDate';
    if (UploadToDate) query += ' AND SubmissionDate <= @UploadToDate';
    if (WorkedWithReliance !== undefined) query += ' AND WorkedWithReliance = @WorkedWithReliance';
    if (RelationshipWithEmployee) query += ' AND RelationshipWithEmployee = @RelationshipWithEmployee';

    const validSortColumns = ['ExperienceYears', 'SubmissionDate', 'FirstName', 'DateOfBirth'];
    if (sortBy && validSortColumns.includes(sortBy)) {
      const direction = sortOrder && sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
      query += ` ORDER BY ${sortBy} ${direction}`;
    }

    const request = pool.request()
      .input('Qualification', sql.NVarChar, Qualification || null)
      .input('Discipline', sql.NVarChar, Discipline || null)
      .input('DomicileState', sql.NVarChar, DomicileState || null)
      .input('ExperienceMin', sql.Int, ExperienceMin || null)
      .input('ExperienceMax', sql.Int, ExperienceMax || null)
      .input('YearOfPassingMin', sql.Int, YearOfPassingMin || null)
      .input('YearOfPassingMax', sql.Int, YearOfPassingMax || null)
      .input('UploadFromDate', sql.Date, UploadFromDate || null)
      .input('UploadToDate', sql.Date, UploadToDate || null)
      .input('WorkedWithReliance', sql.Bit, WorkedWithReliance !== undefined ? WorkedWithReliance : null)
      .input('RelationshipWithEmployee', sql.NVarChar, RelationshipWithEmployee || null);

    const result = await request.query(query);

    const formatted = result.recordset.map(candidate => ({
      ...candidate,
      SubmissionDate: formatDate(candidate.SubmissionDate),
      ResumeDownloadURL: candidate.ResumePath 
        ? `http://localhost:3000/${candidate.ResumePath.replace(/\\/g, '/')}` 
        : null
    }));

    res.status(200).json(formatted);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Filtering failed' });
  }
};
const ExcelJS = require('exceljs');

const exportCandidates = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM Candidates');

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Candidates');

    worksheet.columns = [
      { header: 'ID', key: 'Id', width: 10 },
      { header: 'First Name', key: 'FirstName', width: 20 },
      { header: 'Middle Name', key: 'MiddleName', width: 20 },
      { header: 'Last Name', key: 'LastName', width: 20 },
      { header: 'DOB', key: 'DateOfBirth', width: 15 },
      { header: 'Gender', key: 'Gender', width: 10 },
      { header: 'Domicile State', key: 'DomicileState', width: 20 },
      { header: 'Mobile', key: 'Mobile', width: 15 },
      { header: 'Email', key: 'Email', width: 25 },
      { header: 'Qualification', key: 'Qualification', width: 20 },
      { header: 'Discipline', key: 'Discipline', width: 20 },
      { header: 'Year Of Passing', key: 'YearOfPassing', width: 15 },
      { header: 'Current Employer', key: 'CurrentEmployer', width: 25 },
      { header: 'Current State', key: 'CurrentState', width: 20 },
      { header: 'Experience (Yrs)', key: 'ExperienceYears', width: 15 },
      { header: 'Experience (Mos)', key: 'ExperienceMonths', width: 15 },
      { header: 'Worked With Reliance', key: 'WorkedWithReliance', width: 20 },
      { header: 'Referred By Employee', key: 'RelationshipWithEmployee', width: 20 },
      { header: 'Submission Date', key: 'SubmissionDate', width: 15 },
    ];

    result.recordset.forEach(candidate => {
      candidate.SubmissionDate = formatDate(candidate.SubmissionDate);
      candidate.DateOfBirth = formatDate(candidate.DateOfBirth);
      worksheet.addRow(candidate);
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=candidates.xlsx'
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Export to Excel failed' });
  }
};


module.exports = {
  submitCandidate,
  getAllCandidates,
  getCandidateById,
  deleteCandidate,
  filterCandidates,
  exportCandidates
};
