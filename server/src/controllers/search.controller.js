import Employee from '../models/Employee.js';
import Project from '../models/Project.js';
import Post from '../models/Post.js';

export async function globalSearch(req, res, next) {
    try {
        const query = String(req.query.q || '').trim();

        if (query.length < 2) {
            return res.json({ results: [] });
        }

        // Escape regex special characters
        const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(safeQuery, 'i');

        const [employees, projects, posts, skills] = await Promise.all([

            // SEARCH EMPLOYEES
            Employee.find({
                $or: [
                    { fullName: regex },
                    { designation: regex },
                    { department: regex },
                    { skills: regex },
                ],
            })
                .select(
                    'userId fullName designation department skills profileImage'
                )
                .limit(10)
                .lean(),

            // SEARCH PROJECTS
            Project.find({
                $or: [
                    { name: regex },
                    { description: regex },
                    { requiredSkills: regex },
                    { 'roles.role': regex },
                    { 'roles.skills': regex },
                ],
            })
                .select('name description requiredSkills status')
                .limit(10)
                .lean(),

            // SEARCH POSTS
            Post.find({
                $and: [
                    {
                        $or: [
                            { visibility: 'organisation' },
                            { visibility: { $exists: false } },
                        ],
                    },
                    {
                        $or: [
                            { content: regex },
                            { projectTitle: regex },
                            { skills: regex },
                        ],
                    },
                ],
            })
                .sort({ createdAt: -1 })
                .select('content projectTitle skills author')
                .populate('author', 'name')
                .limit(10)
                .lean(),

            // SEARCH DISTINCT EMPLOYEE SKILLS
            Employee.aggregate([
                { $unwind: '$skills' },
                {
                    $match: {
                        skills: regex,
                    },
                },
                {
                    $group: {
                        _id: { $toLower: '$skills' },
                        name: { $first: '$skills' },
                        employeeCount: { $sum: 1 },
                    },
                },
                { $limit: 10 },
            ]),
        ]);

        const results = [

            // EMPLOYEE RESULTS
            ...employees.map((employee) => ({
                id: employee.userId.toString(),
                type: 'employee',
                name: employee.fullName,
                subtitle: `${employee.designation || 'Employee'} · ${employee.department || 'Unassigned'
                    }`,
                image: employee.profileImage || '',
            })),

            // PROJECT RESULTS
            ...projects.map((project) => ({
                id: project._id.toString(),
                type: 'project',
                name: project.name,
                subtitle: project.description || 'Project',
            })),

            // POST RESULTS
            ...posts.map((post) => ({
                id: post._id.toString(),
                type: 'post',
                name: post.projectTitle || post.content.slice(0, 70),
                subtitle: `Post by ${post.author?.name || 'Employee'}`,
            })),

            // SKILL RESULTS
            ...skills.map((skill) => ({
                id: skill._id,
                type: 'skill',
                name: skill.name,
                subtitle: `${skill.employeeCount} employees`,
            })),
        ];

        return res.status(200).json({
            success: true,
            count: results.length,
            results,
        });

    } catch (error) {
        next(error);
    }
}